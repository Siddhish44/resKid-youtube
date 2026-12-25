# resKid — YouTube Feed Guard

resKid is a browser extension prototype that gives parents simple controls for a child’s YouTube feed. Set daily viewing limits, allow selected channels, and hide feed items that match blocked words.

> An independent project. resKid is not made by, affiliated with, or endorsed by YouTube or Google.

## Features

- Set daily limits for watch time, regular video starts, and Shorts starts.
- Add an optional channel allowlist using channel names or `@handles`.
- Hide feed cards whose visible title or channel text matches a blocked word or phrase.
- Return to YouTube Home after the Shorts limit is reached and hide Shorts cards there.
- After the daily watch-time limit, keep YouTube Home available while blocking links to videos and Shorts.
- Protect the settings screen with a parent password.
- Review today’s counters and reset them from the extension popup.

## Install for development

This prototype runs on desktop Chrome and Chromium-based Microsoft Edge.

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Choose the `resKid-youtube` folder, the one containing `manifest.json`.
6. Open `https://www.youtube.com/` and click the resKid extension icon.

On first use, create a parent password. The settings popup contains the daily limits, channel allowlist, blocked phrases, and reset control.

## Configure the feed

- **Allowed channels:** Add one channel name or handle per line. Leave the list empty to allow any channel unless it matches a blocked phrase.
- **Words to keep out:** Add one word or phrase per line. Matching feed cards are hidden based on the title and channel text YouTube exposes.
- **Daily limits:** Set the maximum watch time, regular video starts, and Shorts starts for the day.
- **Reset today’s limits:** Clear today’s counters and watch time from the popup.

## Data and privacy

Settings and usage data are stored in Chrome’s local extension storage for the current browser profile. The extension reads visible YouTube titles and channel labels to apply feed rules. It also stores daily counters and visited video/Short paths to avoid counting the same page more than once. The current prototype does not send this information to a server.

The parent password is stored as a salted hash in local extension storage. This password gate is a convenience for the browser profile; it is not device-level protection. Someone with access to the profile can change or remove the extension.

## Limitations

- The extension applies to YouTube in the browser profile where it is installed. It does not control the YouTube mobile app, other browsers, or other devices.
- Feed filtering depends on YouTube’s page structure and the channel information exposed on each card. YouTube updates may require changes to the extension, and some cards may not expose enough channel information for a rule to match.
- Viewing counts are based on unique video or Short pages where playback starts. Watch time is counted while a video is playing in a visible browser tab.
- This is a prototype and has not been published to an extension store.

## Built with

- HTML and CSS
- JavaScript
- Chrome Extensions Manifest V3

## Author

**Siddhish Ranjan** · [LinkedIn](https://www.linkedin.com/in/siddhish-ranjan-774011342/) · [GitHub](https://github.com/Siddhish44)

## License

No license has been added yet.
