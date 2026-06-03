# UdhaarKapi

UdhaarKapi is a private Expo / React Native app for tracking udhaar, personal balances, contacts, and shared expense splits.

## Project Status

- This repository is private/proprietary.
- Do not copy, redistribute, publish, or reuse this code without permission from the owner.
- Internal release notes such as `releasenote.txt` are intentionally excluded from Git.

## Privacy Notes

- The app stores user data locally on the device using AsyncStorage.
- Contact names, phone numbers, transactions, categories, bill groups, and settings are not sent to a backend by this codebase.
- Privacy Mode hides sensitive amounts on the home screen, but it is a UI privacy feature, not encrypted storage.
- Avoid committing test data, screenshots, keys, credentials, or private release notes.

## Tech Stack

- Expo SDK 54
- React Native
- Expo Router
- AsyncStorage
- EAS Build for Android release builds

## Setup

Install dependencies:

```bash
npm install
```

Start development:

```bash
npx expo start
```

Run project checks:

```bash
npx expo-doctor
npm run lint
```

## Release Notes

- App version is managed in `app.json`, `package.json`, and `package-lock.json`.
- Android `versionCode` is auto-incremented by EAS production builds because `eas.json` has `autoIncrement` enabled.
- Use EAS for production Android builds:

```bash
npx eas build --profile production --platform android
```

## Ownership

Owner: `hussnainahmadsahi`

All rights reserved unless explicit permission is given.
