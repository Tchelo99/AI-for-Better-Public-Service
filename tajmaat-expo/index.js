import { I18nManager } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// The app switches between Arabic (RTL) and French (LTR) live and mirrors its own layout (see src/ui.js),
// so the phone's own RTL mirroring is turned off. src/ui.js still corrects for it on the very first launch.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
registerRootComponent(App);
