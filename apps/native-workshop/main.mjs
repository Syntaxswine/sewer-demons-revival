import {mountNativeWorkshop} from './browser.mjs';
mountNativeWorkshop({root:document.querySelector('#app'),resourceBase:new URL('./kit/',document.baseURI)}).catch(error=>console.error('Native workshop refused',error));
