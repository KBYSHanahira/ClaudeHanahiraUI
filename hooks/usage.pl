# Adds up the chats Claude Code keeps on this machine, for the settings page: figures, chat titles
# and folder names only, and the start of a session's first real prompt, as its topic. Usage: perl usage.pl <projects folder> <cache file> [-chat] [chat...]
# Chats named after the cache are deleted from the disk first, but for those at work and the one
# with a dash, which is asking. The app keeps a chat's process for days, so an idle one goes too.
# Out, tab separated, one line a file, day and model:
#   U chat folder day model input output cacheRead cacheWrite5m cacheWrite1h ms turns lastSeen
#   T chat title
#   P chat topic
#   W chat who   (the account it was made under, by its name where that is this machine's own)
#   D deleted inUse failed   (chats, when some were named)
# A file is read again only when it has changed. One that is gone keeps its lines: Claude Code
# clears old chats, and what they cost was still spent.
use strict;
use warnings;
use File::Find;
use File::Path 'remove_tree';
use Time::Local;
use Errno;

# The chats are their owner's alone to read, and so is what is taken from them.
umask 077;
my ($root, $cache, @drop) = @ARGV;
my $FORMAT = 'usage 4';
my $PAUSE = 600;    # a longer silence inside a turn (a question left waiting) counts as this many seconds
my (%kept, %stamp);
if (open my $in, '<', $cache) {
  chomp(my $format = <$in> // '');
  my $file;
  while ($format eq $FORMAT and defined(my $l = <$in>)) {
    if ($l =~ /^F\t([^\t]*)\t(.*)$/) { $file = $2; $stamp{$file} = $1; $kept{$file} = '' }
    elsif (defined $file) { $kept{$file} .= $l }
  }
}

my %when;
# The local day and the epoch seconds of `2027-01-15T05:00:12.345Z`; days are worked out once a minute of text.
sub at {
  my ($minute, $second) = $_[0] =~ /^(\d{4}-\d\d-\d\dT\d\d:\d\d):(\d\d)/ or return;
  my $w = $when{$minute} //= do {
    my ($y, $mo, $d, $h, $mi) = split /[-T:]/, $minute;
    my $t = timegm(0, $mi, $h, $d, $mo - 1, $y);
    my @l = localtime $t;
    [sprintf('%04d-%02d-%02d', $l[5] + 1900, $l[4] + 1, $l[3]), $t];
  };
  return ($w->[0], $w->[1] + $second);
}
sub num { $_[0] =~ /"$_[1]":(\d+)/ ? $1 : 0 }
sub plain { my $s = shift; $s =~ s/\\u[0-9a-fA-F]{4}|\\./ /g; $s =~ s/[\t\r\n]/ /g; $s }

# Whether a text gives a password or a key: said to be one, in an address, or by its shape.
sub secret {
  my $s = shift;
  my $name = qr/pass(?:word|wd|phrase)?|\bpwd|secret|token|(?:api|access|private).?key|credentials?|รหัสผ่าน|รหัส|โทเคน/i;
  return 1 if $s =~ /(?:$name)["']?\s*(?:[:=]|\bis\b|คือ)\s*\S/ or $s =~ /--?[\w-]*(?:$name)[\s=]+\S/ or $s =~ m{://[^\s/:@]*:[^\s/@]+@};
  return 1 if $s =~ /\bbearer\s+[A-Za-z0-9._~+\/=-]{8}/i or $s =~ /(?:password|passwd|รหัสผ่าน|รหัส)\s+(?=[\x21-\x7e]*\d)[\x21-\x7e]{6}/i;
  return 1 if $s =~ /\b(?:sk|pk|rk|gh[pousr]|github_pat|glpat|xox[a-z]|npm|hf)[-_][A-Za-z0-9_-]{10}|\b(?:AKIA|ASIA|AIza|eyJ)[A-Za-z0-9_-]{10}|BEGIN [A-Z ]*PRIVATE KEY|\b[0-9a-f]{32}/;
  for ($s =~ /[A-Za-z0-9_+=-]{24,}/g) { return 1 if /\d/ and /[a-z]/ and /[A-Z]/ }
  return 0;
}

# What a session is about: its first prompt that says something, cut short. A greeting, a command or
# a notice says nothing; one that gives a password or a key is never taken.
sub topic {
  my ($s) = $_[0] =~ /"role":"user","content":(?:"|\[.*?"type":"text","text":")([^"\\]*(?:\\.[^"\\]*)*)"/ or return;
  $s =~ s/\\"/"/g;
  $s = plain($s);
  $s =~ s{<system-reminder>.*?</system-reminder>}{ }g;
  $s =~ s/\@"[^"]*"|\@\/\S+/ /g;
  $s =~ s/^\s+|\s+$//g;
  $s =~ s/\s+/ /g;
  return if $s eq '' or $s =~ m{^(?:[</]|\[Request|This session is being continued)} or $s =~ /^(?:h+i+|he+l+o+|hey|test|say ok|ok|yes|สวัสดี\S*)\W*$/i;
  return if secret($s);
  return $s =~ /^((?:[\x00-\x7f]|[\xc0-\xff][\x80-\xbf]*){1,120})/ ? $1 : undef;
}

# The name of the account signed in here. Another's sessions are told by the part before the @.
my ($here, $name) = ('', '');
for my $f (($ENV{CLAUDE_CONFIG_DIR} ? "$ENV{CLAUDE_CONFIG_DIR}/.claude.json" : ()), ($ENV{HOME} // '') . '/.claude.json') {
  open my $in, '<', $f or next;
  local $/;
  my ($account) = <$in> =~ /"oauthAccount"\s*:\s*(\{(?:[^{}]|\{[^{}]*\})*\})/ or next;
  $here = lc $1 if $account =~ /"emailAddress"\s*:\s*"([^"]+)"/;
  $name = plain($1) if $account =~ /"displayName"\s*:\s*"((?:[^"\\]|\\.)+)"/;
  last;
}
sub who { my $mail = lc shift; return $name if $name ne '' and $mail eq $here; return $mail =~ /^([^@]+)@/ ? $1 : '' }

sub count {
  my $path = shift;
  local $_;
  open my $in, '<', $path or return '';
  my $side = $path =~ m{/subagents/};
  my (%sum, %answer, $folder, $title, $named, $before, $chat, $topic, $first, $who);
  # A session's own file is named by it. One branched off another starts with a copy of that one's
  # lines, which keep its id: they were spent there, and are counted there.
  my ($dir, $own) = $path =~ m{^(.*)/([^/]+)\.jsonl$};
  $chat = $own unless $side;
  my %copy;
  while (<$in>) {
    if (/^\{"type":"(custom|ai)-title"/) {
      # A name the person gave wins over the one written for them.
      my $given = $1 eq 'custom';
      if (($given or !$named) and /"(?:customTitle|aiTitle)":"((?:[^"\\]|\\.)+)"/) { $title = plain($1); $named = $given }
      $chat //= $1 if /"sessionId":"([^"]+)"/;
      next;
    }
    if (!$side and !defined $who and index($_, '"attachment":{"type":"session_context"') >= 0) {
      $who = who($1) if /"userEmail":"[^"]*?([^\s"\\]+\@[^\s"\\]+?)\.?[\s"\\]/;
      next;
    }
    my $answer = index($_, '"type":"assistant"') >= 0 && index($_, '"usage":{') >= 0;
    my $said = !$answer && index($_, '"type":"user"') >= 0;
    next unless $answer or $said;
    if (!$side and /"sessionId":"([^"]+)"/ and $1 ne $own) { next if $copy{$1} //= (-e "$dir/$1.jsonl" or exists $kept{"$dir/$1.jsonl"}) ? 1 : 0 }
    my ($day, $t) = at(/.*"timestamp":"([^"]+)"/ ? $1 : '') or next;
    $folder //= $1 if /"cwd":"((?:[^"\\]|\\.)*)"/;
    $chat //= $1 if /"sessionId":"([^"]+)"/;
    my $model = $answer && /"model":"([^"]+)"/ ? $1 : '';
    my $typed = $said && index($_, '"tool_use_id"') < 0 && index($_, '"isMeta":true') < 0;
    if ($typed and !$side and !defined $topic and index($_, '"isCompactSummary":true') < 0 and defined(my $words = topic($_))) {
      # A word or two ("deploy") stands only where nothing fuller follows.
      if (length $words >= 16) { $topic = $words } else { $first //= $words }
    }
    my $row = $sum{"$day\t$model"} //= [(0) x 8];
    unless ($side) {
      # The time Claude worked: from each line to the next, but for the wait before a prompt.
      if (defined $before and !$typed and $t > $before) { my $gap = $t - $before; $row->[5] += 1000 * ($gap > $PAUSE ? $PAUSE : $gap) }
      $row->[6]++ if $typed;
      $before = $t;
    }
    $row->[7] = $t if $t > $row->[7];
    next unless $answer and $model ne '<synthetic>';
    # One answer is written a line for each of its parts, each with the usage so far: the last holds.
    my $id = /"requestId":"([^"]+)"/ ? $1 : /"id":"(msg_[^"]+)"/ ? $1 : "line $.";
    my $u = substr($_, index($_, '"usage":{'), 600);
    my $long = num($u, 'ephemeral_1h_input_tokens');
    my $write = num($u, 'cache_creation_input_tokens');
    $answer{$id} = [$row, num($u, 'input_tokens'), num($u, 'output_tokens'), num($u, 'cache_read_input_tokens'), $write > $long ? $write - $long : 0, $long];
  }
  for my $a (values %answer) { my $row = $a->[0]; $row->[$_] += $a->[$_ + 1] for 0 .. 4 }
  return '' unless defined $chat and %sum;
  $folder = plain($folder // '');
  my $out = defined $title && !secret($title) ? "T\t$chat\t$title\n" : '';
  $topic //= $first;
  $out .= "P\t$chat\t$topic\n" if defined $topic;
  $out .= "W\t$chat\t$who\n" if defined $who and $who ne '';
  for my $k (sort keys %sum) { $out .= join("\t", 'U', $chat, $side ? '' : $folder, $k, @{ $sum{$k} }) . "\n" }
  return $out;
}

find({ no_chdir => 1, wanted => sub {
  return unless /\.jsonl$/;
  my @s = stat $_ or return;
  my $now = "$s[7] $s[9]";
  return if ($stamp{$_} // '') eq $now;
  $kept{$_} = count($_);
  $stamp{$_} = $now;
} }, $root) if -d $root;

# A chat is `<folder>/<id>.jsonl` and, for its helpers and saved outputs, the folder `<folder>/<id>/`.
sub forget {
  my %drop = map { $_ => 1 } grep { !/^-/ } @_;
  my %open = map { substr($_, 1) => 1 } grep { /^-/ } @_;
  my (%files, %chat, %bases);
  (my $sessions = $root) =~ s{[^/]+/*$}{sessions};
  for my $f (glob "\Q$sessions\E/*.json") {
    my ($pid) = $f =~ m{/(\d+)\.json$} or next;
    next unless kill 0, $pid or $!{EPERM};
    open my $in, '<', $f or next;
    local $/;
    my $s = <$in> // '';
    next if $s =~ /"status"\s*:\s*"idle"/;
    $open{$1} = 1 if $s =~ /"sessionId"\s*:\s*"([^"]+)"/;
  }
  for my $f (sort keys %kept) {
    my ($base) = $f =~ m{^(\Q$root\E/[^/]+/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:/|\.jsonl$)} or next;
    push @{ $files{$base} }, $f;
    # The chat's own file says which chat it is; its helpers' only where that one is gone.
    $chat{$base} = $1 if ($f eq "$base.jsonl" or !defined $chat{$base}) and $kept{$f} =~ /^[UTPW]\t([^\t]+)/;
  }
  for my $base (keys %chat) { push @{ $bases{ $chat{$base} } }, $base if $drop{ $chat{$base} } }
  my ($gone, $busy, $failed) = (0, 0, 0);
  for my $id (keys %bases) {
    my @bases = @{ $bases{$id} };
    # Written to a moment ago counts as at work too, should its session not be on record.
    if ($open{$id} or grep { my $w = (stat "$_.jsonl")[9]; $open{ m{([^/]+)$} ? $1 : '' } or $w && time - $w < 120 } @bases) { $busy++; next }
    my $left = 0;
    for my $base (@bases) {
      remove_tree($base, { error => \my $errors }) if -d $base;
      unlink "$base.jsonl";
      if (-e $base or -e "$base.jsonl") { $left = 1; next }
      delete @kept{ @{ $files{$base} } };
    }
    $left ? $failed++ : $gone++;
  }
  return "D\t$gone\t$busy\t$failed\n";
}
my $done = @drop ? forget(@drop) : '';

# Another window may have deleted chats while this one was reading: what is gone from the disk and
# from the cache as it stands now was deleted, and does not come back.
if (open my $in, '<', $cache) {
  my %now;
  while (<$in>) { $now{$1} = 1 if /^F\t[^\t]*\t(.*)$/ }
  for my $f (keys %kept) { delete $kept{$f} unless $now{$f} or -e $f }
}

# Written beside and moved over, so a page in another session never reads half a file.
if (open my $out, '>', "$cache.$$") {
  print $out "$FORMAT\n", map { "F\t$stamp{$_}\t$_\n$kept{$_}" } sort keys %kept;
  close $out and rename "$cache.$$", $cache;
}
print $done, map { $kept{$_} } sort keys %kept;
