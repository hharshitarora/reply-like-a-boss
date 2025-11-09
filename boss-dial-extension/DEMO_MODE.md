# Demo Mode Configuration

## Overview
Boss Dial extension includes an optional demo mode for development and testing purposes. By default, demo mode is **disabled** in production builds.

## How Demo Mode Works
When demo mode is enabled:
- If a user clicks the FAB without selecting any text, the extension will use sample text instead of showing an error
- A notification will indicate that demo text is being used
- This allows developers to test the rewrite functionality without manually selecting text

## Enabling Demo Mode (Development Only)

### Method 1: Environment Variable
Create a `.env` file in the extension directory with:
```
VITE_ENABLE_DEMO_MODE=true
```

### Method 2: Build Command
Set the environment variable when building:
```bash
VITE_ENABLE_DEMO_MODE=true npm run build
```

## Production Safety
- Demo mode is **automatically disabled** in production builds
- The default value for `VITE_ENABLE_DEMO_MODE` is `false`
- Even if accidentally set to `true` in production, users will be prompted to select text

## Sample Demo Text
When demo mode is active, the following sample text is used:
```
"please investigate this at your earliest convenience"
```

This text demonstrates the extension's ability to rewrite overly polite/tentative language into more confident alternatives.

## Important Notes
- **Never enable demo mode in production releases**
- Demo mode is intended only for development and testing
- Users should always be required to select their own text in production






