# How much JavaScript does this page load?

Compare the JS files a browser requests on one route before and after a change. The script compresses each file separately and counts a shared file once per page. Chunk names can change between builds.

It runs locally with Node.js 20 or newer. No dependencies, file uploads or execution of the JavaScript being measured.

## Try it

1. Make two production builds with the same build settings. Open the same page in each with a cold cache. Use the Network tab to identify the JavaScript fetched up to the same point in both runs.
2. Put those files on two lists, one local path per line, relative to the list. Include only files fetched on that visit. Skip source maps and chunks for other routes.
3. Run `node compare.mjs before.txt after.txt`. Paste the Markdown table into your pull request.

For example, if a page used to load the editor on first visit, the lists might look like this.

**before.txt**

```text
old/vendor.js
old/page.js
old/editor.js
```

**after.txt**

```text
new/vendor.js
new/page.js
```

Negative values mean fewer bytes. The script models gzip level 9 and Brotli quality 6. Your CDN settings, caching and request headers can change actual transfer sizes. To check whether the page got faster, measure the user interaction separately. If you deferred a feature, test the first time someone opens it too.

Run `node --test compare.test.mjs` to check the script.

## An example from Base UI

In [Base UI #6577](https://github.com/mui/base-ui/pull/6577), seven Number Field parts repeated the same set of data attributes. I kept one definition and re-exported it. [The project's size check](https://github.com/mui/base-ui/pull/6577#issuecomment-7752952886) measured 410 fewer gzip bytes in the full package. A build using just NumberField.Input stayed the same. That's why I check what the page actually uses before recommending a change.

## Want me to look at a React page?

**$75 USD for one route.** I'll measure a production build, identify the biggest avoidable JS cost I can verify, and send you the file names, evidence and steps to reproduce it. If I can't identify a worthwhile change, I'll say so before we agree to a fix.

**$195 USD total with a fix.** If we agree on a small, self-contained change, I'll also deliver a patch, a regression check and a before/after comparison. The $75 counts toward the total. I'll confirm the scope before starting. No production access needed.

[Send the public page or repo and the interaction that feels slow](mailto:j6236960@gmail.com?subject=React%20bundle%20check). Please leave out passwords, tokens and private customer data. I use AI to help with code and tests.
