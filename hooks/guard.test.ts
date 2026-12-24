import { describe, expect, test } from 'claude-code/testing'

import { crudeRisk, dangerous } from './guard'

const refused = (lines: string[]) => {
  for (const l of lines) expect([l, dangerous(l)]).toEqual([l, true])
}
const passes = (lines: string[]) => {
  for (const l of lines) expect([l, dangerous(l)]).toEqual([l, false])
}

describe('the Bash guard refuses', () => {
  test('volumes removed and the firewall switched on, in any spelling', () => {
    refused([
      'docker compose down -v',
      'docker-compose down -v',
      'podman compose down -v',
      'podman-compose down -v',
      'docker compose down --volumes',
      'docker compose down --volumes=true',
      'docker compose down -t 5 -v',
      'docker compose -f prod.yml down --rmi all -v',
      'docker compose --profile x -p shop down -v',
      'docker compose --unknown value down -v',
      'docker --context prod compose down -v',
      'sudo ufw  enable',
      'sudo ufw --force enable',
      'sudo ufw --force=yes enable',
      '/usr/sbin/ufw enable',
      'A=1 docker compose down -v',
      'cd /srv && docker compose down -v',
      '(cd /srv; docker compose down -v)',
      'if true; then docker compose down -v; fi',
      'f() { docker compose down -v; }; f',
      'timeout 60 docker compose down -v',
      'find . -name x -exec docker compose down -v ;',
      'case $1 in a) docker compose down -v;; esac',
    ])
  })

  test('a line continuation, quotes or a redirection do not hide it', () => {
    refused([
      'docker compose down \\\n  -v',
      'docker compose \\\r\n down --volumes',
      'docker compose down 2>&1 -v',
      'docker compose down "-v"',
      "docker compose down '-v'",
      'docker compose down \\-v',
      'ufw \\\n enable',
      'ufw "enable"',
      'docker compose down -v>/dev/null',
      'docker compose down -v&>/dev/null',
      'docker compose down -v 2>/dev/null',
      'docker compose down>/dev/null -v',
      'ufw enable>/tmp/l',
      'ufw enable</dev/null',
    ])
  })

  test('a comment, a heredoc or a sum before it hides nothing', () => {
    refused([
      "# don't keep data\ndocker compose down -v",
      "echo ok # it's fine\nsudo ufw enable",
      '# say "hi\ndocker compose down -v',
      "cat x <<'EOF'\ndon't\nEOF\nsudo ufw enable",
      'cat x <<EOF && docker compose down -v\nhi\nEOF',
      'x=$((1<<4))\ndocker compose down -v',
      'cat <<EOF\nnever closed\ndocker compose down -v',
    ])
  })

  test('a command run by a shell, another host or a substitution', () => {
    refused([
      "bash -c 'docker compose down -v'",
      "bash -c $'docker compose down -v'",
      'bash -lc "cd /srv && docker compose down -v"',
      'ssh prod "sudo ufw enable"',
      'ssh prod docker compose down -v',
      'tmux new-session -d "docker compose down -v"',
      "ls | xargs -I{} sh -c 'docker compose down -v'",
      'echo "$(docker compose down -v)"',
      'echo $(ufw enable)',
      'echo `ufw enable`',
      'diff <(docker compose down -v) x',
      'git commit -m "$(docker compose down -v)"',
      'cat <<EOF\n$(docker compose down -v)\nEOF',
    ])
  })

  test('a script fed to a shell, or written and run in one line', () => {
    refused([
      'bash <<EOF\ndocker compose down -v\nEOF',
      "ssh h <<'EOF'\nsudo ufw enable\nEOF",
      "cat <<'EOF' | ssh h bash\nufw enable\nEOF",
      'bash <<-EOF\n\tdocker compose down -v\n\tEOF',
      'bash <<< "docker compose down -v"',
      'echo "docker compose down -v" | bash',
      'echo ufw enable | sudo sh',
      "cat > run.sh <<'EOF'\ndocker compose down -v\nEOF\nbash run.sh",
      "cat > /tmp/run.sh <<'EOF'\ndocker compose down -v\nEOF\nchmod +x /tmp/run.sh && /tmp/run.sh",
    ])
  })

  test('a script in quotes that goes on over a line, or stands after an escaped quote', () => {
    refused([
      'ssh prod "cd /srv && docker compose \\\n  -f a.yml down -v"',
      'bash -c "docker compose down \\\n -v"',
      'ssh h "sudo ufw \\\r\n enable"',
      "echo $'it\\'s'; docker compose down -v",
      "echo $'don\\'t' && sudo ufw enable",
      "bash -c $'cd /srv\\ndocker compose down -v'",
    ])
  })

  test('over ssh, whatever options come before the host', () => {
    refused([
      'ssh -tt -p 22 -i ~/.ssh/id prod "docker compose down -v"',
      'ssh -lbob prod "docker compose down -v"',
      'docker compose -p ssh down -v',
      'ssh -o BatchMode=yes -oPort=22 prod sudo ufw enable',
      "ssh h 'bash -s' <<'EOF'\nufw enable\nEOF",
      'echo "ufw enable" | ssh h',
      'echo "ufw enable" | ssh h sudo bash',
      "ssh a \"ssh b 'docker compose down -v'\"",
      'sshpass -p x ssh h "docker compose down -v"',
      'timeout 60 ssh h "docker compose down -v"',
      'echo "ufw enable" | bash -s -- x',
      'echo "ufw enable" | bash -x',
      'echo "ufw enable" | bash -o pipefail',
      'echo "ufw enable" | bash /dev/stdin',
    ])
  })
})

describe('the Bash guard refuses, however the script gets there', () => {
  test('ssh with options after the host, a login shell, a script stored and run over there', () => {
    refused([
      "ssh h -T <<'EOF'\ncd /srv\ndocker compose down -v\nEOF",
      "ssh h -p 2222 <<'EOF'\nufw enable\nEOF",
      'ssh h -p 2222 "docker compose down -v"',
      'ssh -T h -- sudo ufw enable',
      "echo 'ufw enable' | ssh h -T",
      'ssh h sudo -i <<EOF\nufw enable\nEOF',
      'ssh h sudo -s <<EOF\nufw enable\nEOF',
      "ssh h 'sudo -i' <<EOF\nufw enable\nEOF",
      "ssh h 'cat > a.sh; bash a.sh' <<'EOF'\nufw enable\nEOF",
      "ssh h 'cat > /tmp/a.sh && chmod +x /tmp/a.sh && /tmp/a.sh' <<'EOF'\nufw enable\nEOF",
      "ssh h 'tee a.sh | bash' <<'EOF'\nufw enable\nEOF",
      "ssh h 'tee a.sh; sh a.sh' <<'EOF'\nufw enable\nEOF",
    ])
  })

  test('a login shell of sudo here, and options of sudo before the command', () => {
    refused([
      'sudo -i <<EOF\nufw enable\nEOF',
      'sudo -s <<EOF\nufw enable\nEOF',
      'sudo -iu root <<EOF\nufw enable\nEOF',
      'echo "ufw enable" | sudo -i',
      'sudo -u root ufw enable',
      'sudo --user root ufw enable',
      'sudo -E env A=1 ufw enable',
      '/usr/bin/sudo ufw enable',
      'nice -n 10 docker compose down -v',
      'timeout -k 5 60 docker compose down -v',
      'sudo -u root bash -c "docker compose down -v"',
      'find . | xargs -n 1 docker compose down -v',
    ])
  })

  test('the flag given a value, a script written by echo, or printed into the shell', () => {
    refused([
      'docker compose down -v=true',
      'docker compose down -v=1',
      "echo 'docker compose down -v' > a.sh; bash a.sh",
      "printf 'ufw enable\\n' >> a.sh && sh a.sh",
      "echo 'ufw enable' | tee a.sh; bash a.sh",
      "echo 'ufw enable' | sudo tee /opt/a.sh >/dev/null; sudo /opt/a.sh",
      "bash <(echo 'docker compose down -v')",
      "source <(echo 'ufw enable')",
      ". <(echo 'ufw enable')",
      "bash < <(echo 'ufw enable')",
      "bash -c \"$(echo 'docker compose down -v')\"",
      "bash -c \"$(cat <<'EOF'\ndocker compose down -v\nEOF\n)\"",
      "ssh h \"$(cat <<'EOF'\ndocker compose down -v\nEOF\n)\"",
      "eval \"$(echo 'ufw enable')\"",
      "bash <<< \"$(echo 'ufw enable')\"",
      "cat <<EOF | bash\n$(echo 'ufw enable')\nEOF",
      "bash -x a.sh <(date); bash -c 'cd /srv; bash -s' <<'EOF'\nufw enable\nEOF",
      "su - bob -c 'docker compose down -v'",
      "su -s /bin/bash -c 'ufw enable' bob",
      "flock /tmp/l bash -c 'ufw enable'",
    ])
  })
})

describe('the Bash guard lets through', () => {
  test('text a script only reads, a syntax check, a file named in passing', () => {
    passes([
      "git log --grep 'ufw enable' | bash -c 'head -3'",
      "bash -c 'cat > n.md' <<'EOF'\nufw enable\nEOF",
      "cat > deploy.sh <<'EOF'\nufw enable\nEOF\nbash -n deploy.sh",
      "cat > README.md <<'EOF'\nufw enable\nEOF\nssh h ls README.md",
      "cat > README.md <<'EOF'\nufw enable\nEOF\nbash scripts/check.sh README.md",
      'bash scripts/x.sh -c "ufw enable"',
      'sudo -u bob grep ufw enable x',
      "find . -name '*.sh' | xargs grep -n ufw enable",
      'timeout 60 grep -rn ufw enable docs',
      'docker compose down -v=false',
      'docker compose down -v=0',
      "su bob -c 'cat > n.md' <<'EOF'\nufw enable\nEOF",
      "echo 'never ufw enable' > notes.md; cat notes.md",
      "ssh h -T 'cat > notes.md' <<'EOF'\nufw enable\nEOF",
      'git commit -m "$(echo \'docs: ufw enable\')" && bash scripts/x.sh',
      "bash scripts/x.sh \"$(echo 'ufw enable')\"",
      'command -v ufw && echo enable',
    ])
  })

  test('other commands, and flags that only look alike', () => {
    passes([
      'docker compose up -d --build',
      'docker compose ps',
      'docker compose logs -f',
      'docker compose down',
      'docker compose down --verbose',
      'docker compose down --volumes=false',
      'docker compose down && git log -v',
      'docker compose down; ls -v',
      'docker compose -p a-down down --env-file .env-v',
      'docker compose run --rm app down -v',
      'docker compose exec app migrate down -v',
      'docker run -v /a:/b image',
      'sudo ufw allow 9020/tcp',
      'ufw status',
      'ufw --dry-run enable',
      'sudo ufw --dry-run enable',
    ])
  })

  test('text another host only stores or searches, and an argument of a script file', () => {
    passes([
      "echo \"note: docker compose down -v\" | ssh h 'cat >> notes.txt'",
      'cat notes.md | grep "docker compose down -v" | ssh h "cat"',
      'ssh h grep "docker compose down -v" file',
      'ssh h \'grep "docker compose down -v" file\'',
      'bash scripts/log.sh "docs: never run docker compose down -v"',
      'echo "docker compose down -v" | bash scripts/log.sh',
      'ssh h docker compose ps',
    ])
  })

  test('the same words as text: a message, a search, a comment, a file being written', () => {
    passes([
      'echo "ufw enable"',
      'echo docker compose down -v',
      'man ufw enable',
      'rg ufw enable docs/',
      'git commit -m "docs: never ufw enable"',
      'grep "docker compose down -v" README.md',
      'grep -rl "docker compose down -v" . | xargs grep "docker compose down -v"',
      '# docker compose down -v',
      'ls # ufw enable',
      'echo "see $(date): ufw enable"',
      'git commit -m "at $(date): ufw enable"',
      "git commit -m \"$(cat <<'EOF'\nGuard refuses docker compose down -v\n\nIt's `ufw enable` too\nEOF\n)\"",
      'cat > R.md <<EOF\nRun docker compose down -v to reset.\nEOF',
      "cat > d.md <<'EOF'\nsudo ufw enable\nEOF\nprettier d.md",
      "cat > a.test.ts <<'EOF'\nexpect(dangerous('docker compose down -v'))\nEOF\nbun test a.test.ts",
      "python3 - <<'E'\nprint('docker compose down -v')\nE",
    ])
  })
})

describe('the crude look', () => {
  test('sees both without reading the line', () => {
    expect(crudeRisk('docker compose down --volumes')).toBe(true)
    expect(crudeRisk('sudo ufw enable')).toBe(true)
    expect(crudeRisk('ls -la')).toBe(false)
  })

  test('neither look takes long on any text', () => {
    for (const s of ['down -', 'ufw ', 'docker ', 'docker-compose ', 'docker compose --x ', '"', '$(', '((', '<<E\n', "'", 'bash "x y" ', 'cat <<E\nx\nE\n', 'ssh a ', 'ssh a "b c" ', "$'a\\'b' ", 'bash -c "$(', 'sudo -u a ', 'bash <(echo ', 'echo x > a; bash a; ']) {
      const text = s.repeat(60_000 / s.length)
      const from = performance.now()
      crudeRisk(text)
      try {
        dangerous(text)
      } catch {
        // Nested past the stack: it throws, and the caller falls back on the crude look.
      }
      expect([s, performance.now() - from < 1000]).toEqual([s, true])
    }
  })
})

test('a command line handed to git, env or trap is read as one', () => {
  for (const l of [
    'git submodule foreach docker compose down -v',
    "git submodule foreach --recursive 'ufw enable'",
    "git rebase -x 'docker compose down -v' HEAD~1",
    "git bisect run sh -c 'docker compose down -v'",
    "env -S 'docker compose down -v'",
    "trap 'docker compose down -v' EXIT",
  ]) expect([l, dangerous(l)]).toEqual([l, true])
  for (const l of [
    "git commit -m 'rebase -x docker compose down -v'",
    'git log --grep=foreach -- docker compose down -v',
    "git rebase -x 'bun test' main",
    'trap - EXIT',
    'env -S "bun test"',
  ]) expect([l, dangerous(l)]).toEqual([l, false])
})
