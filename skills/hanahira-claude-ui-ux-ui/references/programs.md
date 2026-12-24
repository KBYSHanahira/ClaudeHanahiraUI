# Beyond the web

Read only the section for the program at hand. Written in December 2026; the platform's current docs win.

## Phone and tablet

iOS, Android, Flutter, React Native.

- The system may close the app at any moment in the background. Save drafts and place as they change, not on exit, and test by having the system kill the app and coming back. On Android, turning the device or changing the theme can rebuild the screen too.
- Android's back and iOS's own way back or dismiss work on every screen, sheets and dialogs included.
- Ask for a permission at the moment it is needed, with the reason in view. Refused is a normal state: the rest still works, and there is a way to Settings.
- Content stays clear of notches, system bars and the keyboard. The field being typed in stays in view.
- Follow the system's text size, dark mode and reduced motion. Try the largest text size.
- Expect no network, a changed network, and an old version of the app talking to a new server.
- State: one owner per screen (view model, observable, bloc, whatever the project uses). In Flutter, dispose controllers and check `mounted` after an `await`. In SwiftUI and Compose, state made in the body or without `remember` is lost at the next draw.
- Secrets go in Keychain or behind a Keystore key, never in plain preferences.

## Desktop

Windows, macOS, Linux: WPF, WinUI, Qt, GTK, SwiftUI, AppKit, Swing, JavaFX. Electron and Tauri: read `web.md` too.

- Only the interface thread touches the interface. Long work goes to another thread or process and hands its result back through the toolkit's own way (`Dispatcher`, signals, `invokeLater`, `GLib.idle_add`).
- Every command has a keyboard way, and the platform's shortcuts keep their meaning: Cmd on macOS, Ctrl elsewhere. Tab order follows the eye.
- Remember the window's size and place, and check that the screen it was on still exists. Test at 100% and 200% scaling, and moving between two screens.
- Closing with unsaved work offers Save, Don't Save and Cancel.
- Decide what a second start does: a new window, or the first one brought forward.
- Settings and data go in the folders the system names for them, not beside the program.
- Electron: `contextIsolation` on, `nodeIntegration` off, and a narrow preload that checks what it is sent.

## Terminal

Commands and full-screen terminal programs.

- The result goes to stdout, everything else to stderr. Exit 0 only on success. Someone will pipe it.
- Ask questions, draw progress and use colour only when a terminal is there, and honour `NO_COLOR`. Every question has a flag that answers it, so scripts can run it.
- `--help` opens with a real example. An error names what was wrong and what to type instead. It never shows a stack trace unless asked to.
- What cannot be typed back in a moment asks before it goes, or offers `--dry-run`; without a terminal it refuses unless given `--yes`. For one small item, printing what was removed is enough.
- Ctrl+C stops at once and leaves no half-written file. A closed pipe is not an error.
- Full screen: use the alternate screen, and restore the cursor, echo and mode on every way out, crashes included. Redraw on resize, and say so when the window is too small. Show the keys that work; `q` or Esc gets out.
- Measure text by its columns: Thai marks above and below take none (but `ำ` takes one), Japanese letters take two. Outside text may hold escape codes: strip control characters before printing it.

## Games

Unity, Unreal, Godot, a canvas.

- Input answers within a frame or two, even if only with a sound or a pose. Remember a press that came a moment early.
- Movement follows elapsed time, not the frame count; physics runs on its fixed step. Read presses each frame and use them in the step, or some are lost.
- Pausing, losing focus, or unplugging the controller stops the game safely. Prompts follow the device last touched.
- Controls can be remapped, subtitles can be turned on, shaking and flashing can be turned off, and nothing hangs on colour alone.
- The save carries a version, and an old or broken one never crashes the start.
- What must stay on screen anchors to the safe area: try 16:9, 21:9, 4:3 and a phone.
- In play, create nothing each frame. In a shared game the server decides; the player's machine only guesses.

## Bots, chat and voice

- Acknowledge at once, then work: platforms resend what is not answered in time, so handle the same event twice without doing the work twice.
- Say in the first message what it can do. When it does not understand, offer the two or three likeliest things, and a person if there is one.
- Several people may talk at once: keep each conversation's state apart, let it expire, and give a way to start over.
- Buttons in old messages can still be pressed. Check that the choice is still open, and who pressed it.
- Keep to the platform's length and rate limits, and mark up or escape outside text by its rules.
- Voice: one question at a time, the choices last, silence and noise handled, important details read back before acting.
