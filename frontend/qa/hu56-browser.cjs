// Requires the production frontend at 127.0.0.1:4200 and a local Chrome CDP at :9223.
// API responses are simulated; no email or real account is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const target = await (await fetch('http://127.0.0.1:9223/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const requests = [];
  const exceptions = [];
  let responseStatus = 200;
  let responseBody = { mensaje: 'OK' };
  let releaseRequest;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.addEventListener('message', async event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const promise = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) promise?.reject(new Error(message.error.message));
      else promise?.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = message.params;
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') {
        await send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: [
          { name: 'Access-Control-Allow-Origin', value: '*' },
          { name: 'Access-Control-Allow-Methods', value: 'POST, GET, OPTIONS' },
          { name: 'Access-Control-Allow-Headers', value: 'content-type' },
        ] });
        return;
      }
      if (url.pathname.endsWith('/test')) {
        await send('Fetch.fulfillRequest', { requestId, responseCode: 200, body: btoa('OK') });
        return;
      }
      requests.push({ path: url.pathname, method: request.method, body: JSON.parse(request.postData || '{}') });
      const respond = () => send('Fetch.fulfillRequest', {
        requestId, responseCode: responseStatus,
        responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
        body: Buffer.from(JSON.stringify(responseBody)).toString('base64'),
      });
      if (releaseRequest === null) releaseRequest = respond;
      else await respond();
    } else if (url.origin === 'http://127.0.0.1:4200') {
      await send('Fetch.continueRequest', { requestId });
    } else {
      await send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
    }
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error((result.exceptionDetails.exception?.description || result.exceptionDetails.text) + '; expression: ' + expression);
    return result.result.value;
  };
  const until = async expression => {
    const start = Date.now();
    while (!await evaluate(expression)) {
      if (Date.now() - start > 8000) throw new Error('Browser condition timed out: ' + expression + '; ' + JSON.stringify(exceptions));
      await new Promise(resolve => setTimeout(resolve, 30));
    }
  };
  const navigate = async route => {
    await send('Page.navigate', { url: 'http://127.0.0.1:4200' + route });
    await until('!!document.querySelector("h1")');
  };
  const fill = (selector, value) => evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); input.value = ${JSON.stringify(value)}; input.dispatchEvent(new Event('input', {bubbles:true})); input.dispatchEvent(new Event('blur')); })()`);
  const submit = () => evaluate('document.querySelector("form").requestSubmit()');
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await navigate('/recuperar-contrasena');
    assert.equal(await evaluate('document.querySelectorAll("input").length'), 1);
    assert.equal(await evaluate('!!document.querySelector("app-sidebar, app-navbar")'), false);
    await submit();
    await until('!!document.querySelector(".login__error")');
    await fill('#recuperar-correo', 'qa@ucb.edu.bo');
    releaseRequest = null;
    await submit();
    await until('document.querySelector("button[type=submit]").disabled');
    await until('document.querySelector("form").getAttribute("aria-busy") === "true"');
    await submit();
    while (!releaseRequest) await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(requests.length, 1);
    assert.deepEqual(requests[0], { path: '/api/estudiantes/recuperar-contrasena/solicitar', method: 'POST', body: { correoElectronico: 'qa@ucb.edu.bo' } });
    await releaseRequest();
    releaseRequest = undefined;
    await until('!!document.querySelector("[role=status]")');
    assert.equal(await evaluate('!!document.querySelector("form")'), false);

    const sizes = [[1440, 900], [768, 1024], [375, 812], [320, 740]];
    const screenshots = process.env.HU56_SCREENSHOTS;
    if (screenshots) fs.mkdirSync(screenshots, { recursive: true });
    for (const [width, height] of sizes) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
      for (const route of ['/recuperar-contrasena', '/reset-password?token=qa-only']) {
        await navigate(route);
        assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `overflow ${route} ${width}`);
        assert.equal(await evaluate('!!document.querySelector("app-sidebar, app-navbar")'), false);
        if (route.includes('reset')) {
          assert.equal(await evaluate('location.search'), '');
          assert.equal(await evaluate('document.querySelectorAll("input[type=password]").length'), 2);
          await evaluate('document.querySelector("#nuevaContrasena").focus()');
          await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
          await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
          assert.equal(await evaluate('document.activeElement.classList.contains("login__mostrar-contrasena")'), true);
          await evaluate('document.querySelector(".login__mostrar-contrasena").click()');
          await until('document.querySelector("#nuevaContrasena").type === "text"');
          await evaluate('document.querySelector(".login__mostrar-contrasena").click()');
        }
        await evaluate('document.querySelector(".login__language-toggle").click()');
        await until('document.querySelector("h1").textContent.includes("password")');
        if (screenshots) {
          const screenshot = await send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(screenshots, `${route.includes('reset') ? 'reset' : 'request'}-${width}.png`), Buffer.from(screenshot.data, 'base64'));
        }
        await evaluate('document.querySelector(".login__language-toggle").click()');
      }
    }
    await navigate('/reset-password');
    assert.equal(await evaluate('!!document.querySelector("form")'), false);
    await navigate('/reset-password?token=qa-only');
    await send('Page.reload');
    await until('!!document.querySelector("[role=alert]")');
    assert.equal(await evaluate('!!document.querySelector("form")'), false);

    for (const failure of ['invalid', 'expired', 'used']) {
      responseStatus = 400;
      responseBody = failure === 'used' ? 'El enlace de recuperación ya fue utilizado o ha sido invalidado' : 'El enlace de recuperación es inválido o ha expirado';
      await navigate('/reset-password?token=qa-' + failure);
      await fill('#nuevaContrasena', 'TestClave1!');
      await fill('#confirmarNuevaContrasena', 'TestClave1!');
      await submit();
      await until('!!document.querySelector("[role=alert]")');
      assert.equal(await evaluate('!!document.querySelector("form")'), false);
      assert.equal(await evaluate(`!!document.querySelector('a[routerLink="/recuperar-contrasena"]')`), true);
    }
    responseStatus = 200;
    responseBody = { mensaje: 'OK' };
    await navigate('/reset-password?token=qa-success');
    await fill('#nuevaContrasena', 'TestClave1!');
    await fill('#confirmarNuevaContrasena', 'TestClave1!');
    await submit();
    await until('!!document.querySelector("[role=status]")');
    assert.equal(await evaluate('!!document.querySelector("form")'), false);
    assert.deepEqual(requests.at(-1), { path: '/api/estudiantes/recuperar-contrasena/confirmar', method: 'POST', body: { token: 'qa-success', nuevaContrasena: 'TestClave1!', confirmarNuevaContrasena: 'TestClave1!' } });
    assert.equal(await evaluate('JSON.stringify(localStorage).includes("qa-success") || JSON.stringify(sessionStorage).includes("qa-success")'), false);
    await evaluate(`document.querySelector('a[routerLink="/login"]').click()`);
    await until('location.pathname === "/login"');
    assert.deepEqual(exceptions, []);
    console.log('HU-56 browser QA passed: request, duplicate prevention, reset, missing/rejected links, success, login, URL removal, reload, ES/EN, no layout, no overflow at 1440/768/375/320px. HTTP mocked; no real email sent.');
  } finally {
    await fetch('http://127.0.0.1:9223/json/close/' + target.id);
    ws.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
