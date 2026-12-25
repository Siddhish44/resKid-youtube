# Family Feed for YouTube

A small Chrome/Edge extension prototype that lets a parent shape YouTube in one browser profile.

## Install

1. Open `chrome://extensions` (or `edge://extensions`) in the browser.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select this folder.
4. Open YouTube, then click the Family Feed extension button to set the rules.

## What it does

- Enables or pauses the rules.
- Sets a daily watch-time cap and daily counts for regular videos and Shorts.
- Hides feed cards whose visible title/channel text matches blocked phrases.
- When an allowlist is present, hides cards unless their channel text/URL matches a listed channel name or handle.
- Tracks watch time while a YouTube video is actively playing in a visible tab, and counts a unique video or Short when playback starts.
- Sends the viewer to YouTube Home when the Shorts allowance is used, then hides Shorts in the feed while leaving other YouTube content available.
- Checks the current video's title and channel against the restricted words and channel allowlist, in addition to filtering feed cards.
- Keeps settings and daily usage in this browser profile's local extension storage.
- Prompts for a parent password before showing settings. On first open, create the password; it is stored as a salted hash in extension storage.
- Provides a parent-only button to reset today's counters and watch time.
- On the daily watch-time limit, navigates to YouTube Home and leaves it visible behind a click-blocking screen that says “Daily limit reached.”

The prototype is designed for YouTube's current page structure. YouTube can change its markup, and channel labels on some cards may not be exposed consistently, so review the child account's feed after setting rules. The extension applies to the browser profile where it is installed; it does not change YouTube account settings or control other devices.
