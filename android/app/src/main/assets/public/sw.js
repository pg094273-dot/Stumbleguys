/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "63f61c655f2bf6ee1ed67261d40e61ee"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b00344a9cdb746f22c47535b28856ee8"
  }, {
    "url": "pwa-192x192.png",
    "revision": "41ec8aec152c508ad4aafb6c7cf086d4"
  }, {
    "url": "index.html",
    "revision": "201f3889bd472ac6cfe5e871ad6c03d5"
  }, {
    "url": "icon.svg",
    "revision": "e73fd15b75e4986ddc09c72457fbcadf"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "62e9d6f65b28c05f7a9770496be34c38"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-jJXF7_ot.css",
    "revision": null
  }, {
    "url": "assets/index-CZfZ090h.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "62e9d6f65b28c05f7a9770496be34c38"
  }, {
    "url": "icon.svg",
    "revision": "e73fd15b75e4986ddc09c72457fbcadf"
  }, {
    "url": "pwa-192x192.png",
    "revision": "41ec8aec152c508ad4aafb6c7cf086d4"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b00344a9cdb746f22c47535b28856ee8"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "63f61c655f2bf6ee1ed67261d40e61ee"
  }, {
    "url": "manifest.webmanifest",
    "revision": "7f80636b30edbf72ffc6b9181a028b86"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
