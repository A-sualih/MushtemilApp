const fs = require('fs');
const path = require('path');

const target = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-track-player',
  'android',
  'src',
  'main',
  'java',
  'com',
  'doublesymmetry',
  'trackplayer',
  'module',
  'MusicModule.kt'
);

if (!fs.existsSync(target)) {
  console.log('patch-track-player: MusicModule.kt not found, skipping.');
  process.exit(0);
}

let content = fs.readFileSync(target, 'utf8');
let changed = false;

const replacements = [
  [
    'callback.resolve(Arguments.fromBundle(musicService.tracks[index].originalItem))',
    'callback.resolve(musicService.tracks[index].originalItem?.let { Arguments.fromBundle(it) })',
  ],
  [
    `else Arguments.fromBundle(\n                musicService.tracks[musicService.getCurrentTrackIndex()].originalItem\n            )`,
    `else musicService.tracks[musicService.getCurrentTrackIndex()].originalItem?.let {\n                Arguments.fromBundle(it)\n            }`,
  ],
  [
    `else Arguments.fromBundle(\r\n                musicService.tracks[musicService.getCurrentTrackIndex()].originalItem\r\n            )`,
    `else musicService.tracks[musicService.getCurrentTrackIndex()].originalItem?.let {\r\n                Arguments.fromBundle(it)\r\n            }`,
  ],
];

for (const [from, to] of replacements) {
  if (content.includes(from)) {
    content = content.replace(from, to);
    changed = true;
  }
}

const changedNullability = changed;

// Fix TurboModuleInteropUtils$ParsingException on React Native New Architecture:
// Kotlin single-expression `fun foo(...) = scope.launch { ... }` returns `Job`
// instead of `Unit` (Java `void`), which crashes RN 0.88 on startup.
// Convert every `@ReactMethod fun ... = scope.launch { ... }` to a block body.
let turboFixedCount = 0;
function fixScopeLaunchReturnTypes(src) {
  const regex = /(@ReactMethod\s+(?:@[^\n]+\s+)*fun\s+\w+\s*\([^)]*\))\s*=\s*scope\.launch\s*\{/g;
  let result = '';
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(src)) !== null) {
    const startOfBody = match.index + match[0].length - 1; // points to '{'
    let depth = 0;
    let endOfBody = -1;
    for (let i = startOfBody; i < src.length; i++) {
      const ch = src[i];
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          endOfBody = i;
          break;
        }
      }
    }
    if (endOfBody === -1) continue;

    result += src.slice(lastIndex, match.index);
    result += `${match[1]} {\n        scope.launch {${src.slice(startOfBody + 1, endOfBody)}\n        }\n    }`;
    lastIndex = endOfBody + 1;
    turboFixedCount++;
  }

  result += src.slice(lastIndex);
  return result;
}

const afterTurbo = fixScopeLaunchReturnTypes(content);
if (turboFixedCount > 0) {
  content = afterTurbo;
  changed = true;
}

if (changed) {
  fs.writeFileSync(target, content, 'utf8');
  if (changedNullability) {
    console.log('patch-track-player: Patched MusicModule.kt for Kotlin Bundle? nullability.');
  }
  if (turboFixedCount > 0) {
    console.log(`patch-track-player: Converted ${turboFixedCount} @ReactMethod scope.launch functions to void/Unit for New Architecture.`);
  }
} else {
  console.log('patch-track-player: MusicModule.kt already patched.');
}

// Patch MusicService.kt for Android 12-16 ForegroundServiceStartNotAllowedException
// and ReactNativeHost New Architecture exception.
const serviceTarget = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-track-player',
  'android',
  'src',
  'main',
  'java',
  'com',
  'doublesymmetry',
  'trackplayer',
  'service',
  'MusicService.kt'
);

if (fs.existsSync(serviceTarget)) {
  let svc = fs.readFileSync(serviceTarget, 'utf8');
  let svcChanged = false;

  const fgOld = `        startForeground(EMPTY_NOTIFICATION_ID, notification)\n        @Suppress("DEPRECATION")\n        stopForeground(true)`;
  const fgOldCrlf = `        startForeground(EMPTY_NOTIFICATION_ID, notification)\r\n        @Suppress("DEPRECATION")\r\n        stopForeground(true)`;
  const fgNew = `        try {\n            startForeground(EMPTY_NOTIFICATION_ID, notification)\n            @Suppress("DEPRECATION")\n            stopForeground(true)\n        } catch (e: Exception) {\n            Timber.w(e, "Skipping empty foreground notification")\n        }`;
  if (svc.includes(fgOld) && !svc.includes('Skipping empty foreground notification')) {
    svc = svc.replace(fgOld, fgNew);
    svcChanged = true;
  } else if (svc.includes(fgOldCrlf) && !svc.includes('Skipping empty foreground notification')) {
    svc = svc.replace(fgOldCrlf, fgNew);
    svcChanged = true;
  }

  const rnhOld = 'reactNativeHost.reactInstanceManager.currentReactContext';
  const rnhNew = 'runCatching { reactNativeHost.reactInstanceManager.currentReactContext }.getOrNull()';
  if (svc.includes(rnhOld) && !svc.includes(rnhNew)) {
    svc = svc.split(rnhOld).join(rnhNew);
    svcChanged = true;
  }

  if (svcChanged) {
    fs.writeFileSync(serviceTarget, svc, 'utf8');
    console.log('patch-track-player: Patched MusicService.kt for foreground service & New Architecture safety.');
  } else {
    console.log('patch-track-player: MusicService.kt already patched.');
  }
}
