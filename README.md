# Vision Board

Making a mood board takes a pile of magazines, scissors and glue, and ideas often arrive when you have none of them. This app puts them on your phone. Browse a magazine rack, cut out images with scissors, a knife or a tear, then arrange, tape and glue them onto a board. You can also cut up your own photos and magazine pages.

Status: early demo, using public domain issues of Gazette du Bon Ton (1922) and Vogue (January 1925). Vision boards come first, scrapbooks later.

The app calls itself "Paper scissors board" for now. That name is a placeholder.

## Run it

There is nothing to install or build, but the app needs a small local web server. Opening `index.html` by double-clicking won't load the magazine pages.

1. Download the code: click **Code**, then **Download ZIP** on GitHub and unzip it, or run `git clone https://github.com/lala24swim-cmd/vision-board.git`.
2. Open a terminal in the folder that contains `index.html` and run:

   ```
   python3 -m http.server 8000
   ```

   On Windows, use `py -m http.server 8000`. If you have Node instead of Python, use `npx serve -l 8000`.
3. Go to <http://localhost:8000> in your browser.

To try it on a phone, connect the phone to the same Wi-Fi and open `http://<your computer's IP address>:8000`. Anyone on that Wi-Fi can open it too, so stop the server with Ctrl+C when you're done.

A short tutorial opens on your first visit. The **?** button replays it.

## Good to know

- Your board is saved only in the browser you used. It doesn't sync between devices or people.
- There is one board at a time. Use **Save image** to keep a copy before you clear it.
- Touch has been tested only in simulation, so reports from real phones are useful.

## Find your way around the code

It's plain HTML, CSS and JavaScript with no framework.

| Path | What's in it |
| --- | --- |
| `index.html` | The page: toolbars, icons and dialogs |
| `app.css` | How it looks |
| `app.js` | How it works: page turning, cutting, the board, saving and the tutorial |
| `pages/` | Magazine scans: `g00`–`g19` are the Gazette, `v00`–`v11` are Vogue |

The magazines on the rack are listed in `MAGS` near the top of `app.js`.

## Work on it together

1. Make a branch for your change.
2. Run the app and try the change at phone size.
3. Open a pull request that says what changed, with a screenshot if it's visible.

## Magazine pages

The scans come from the Internet Archive: [Gazette du Bon Ton](https://archive.org/details/GazettedubontonTome) and [Vogue, January 1, 1925](https://archive.org/details/sim_vogue_1925-01-01_65_1). Both issues are out of copyright in the US. Other countries' rules differ, and Vogue is still a trademark.

Only add pages we have the right to use. Look them over first, too: some old ads contain offensive stereotypes, and one Vogue page (`v02`) was left out for that reason.
