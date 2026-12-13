# Store mobile wrapper

The native Android and iOS shells live in `store/mobile` and load the storefront from `store/web`. The storefront remains the UI source; Capacitor adds native back navigation, status bar styling, and the operating-system share sheet.

## Development

Use Node.js 24 or newer, install Android Studio and its SDK for Android builds, and use macOS with Xcode 27 or newer for iOS builds. Install workspace dependencies at the repository root, then copy `store/mobile/.env.example` to `store/mobile/.env` and set `CAPACITOR_SERVER_URL` to the store URL.

```bash
make install
Copy-Item store/mobile/.env.example store/mobile/.env
make mobile-assets
make mobile-sync
make mobile-add-android
make mobile-android
make mobile-build-android
```

On macOS, use `make mobile-add-ios`, `make mobile-ios`, and `make mobile-build-ios` for the iOS target. Native project additions are one-time operations; use `make mobile-sync` after later web or plugin changes.

## Release boundary

The current wrapper uses Capacitor's remote `server.url` mode to load the hosted storefront. Capacitor documents that option for live reload, not production packaging. Keep this setup for internal previews only. A store-ready binary needs a supported production delivery model, device testing, signing, privacy disclosures, and store review. Apple requires app value beyond a repackaged website; Google Play also restricts apps that only present a website WebView. See [Capacitor configuration](https://capacitorjs.com/docs/v9/config), [Apple App Review Guideline 4.2](https://developer.apple.com/app-store/review/guidelines/), and [Google Play webview policy](https://support.google.com/googleplay/android-developer/answer/18977446).

Do not submit a binary while it depends on the preview-only remote URL configuration.
