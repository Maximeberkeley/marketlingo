/**
 * Home-screen widgets (Leo, Today's path, Flip card).
 *
 * Everything in this folder is native Swift that ships only in a store build;
 * the app feeds it through lib/widgetBridge. The App Group below must match
 * app.json (ios.entitlements) and WIDGET_APP_GROUP in lib/widgetSnapshot.
 *
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: 'widget',
  name: 'MarketLingoWidgets',
  displayName: 'MarketLingo',
  bundleIdentifier: '.widgets',
  // Tapping a widget without opening the app (App Intents) needs iOS 17.
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit', 'AppIntents'],
  icon: '../../assets/icon.png',
  colors: {
    $accent: '#7C3AED',
    $widgetBackground: { light: '#FFFFFF', dark: '#1F1B2E' },
  },
  images: {
    LeoWaving: '../../assets/widget/leo-waving.png',
    LeoSleeping: '../../assets/widget/leo-sleeping.png',
    LeoRain: '../../assets/widget/leo-rain.png',
    LeoCelebrating: '../../assets/widget/leo-celebrating.png',
    LeoSassy: '../../assets/widget/leo-sassy.png',
    LeoThinking: '../../assets/widget/leo-thinking.png',
    LeoJumping: '../../assets/widget/leo-jumping.png',
    LeoReading: '../../assets/widget/leo-reading.png',
  },
  entitlements: {
    'com.apple.security.application-groups':
      config.ios.entitlements['com.apple.security.application-groups'],
  },
});
