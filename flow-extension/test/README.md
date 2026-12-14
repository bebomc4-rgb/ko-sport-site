# فحص إضافة Flow بلا Flow الحقيقي

نسخة مزيّفة من Google Flow (مبنية من الأزرار والنصوص الحقيقية يلي وصلت بالفحوصات) + موقع KO SPORT مزيّف، والإضافة الحقيقية بتشتغل ضدّها بكروم بلا شاشة.

```
cd flow-extension/test
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 30 -subj "/CN=flow.google.com" -addext "subjectAltName=DNS:flow.google.com,DNS:ko-sport.online,DNS:raw.githubusercontent.com"
node server.mjs &                       # MOCK_CFG='{"blockAt":2}' أو '{"pickerCloseOnSelect":true,"uploadAutoAdd":false}' أو '{"clearMs":99999999}'
NODE_TLS_REJECT_UNAUTHORIZED=0 node run.mjs ..   # بيطبع الخطوات، وسطور [flow] SUBMIT / [site] SET-ED بالخادم
```
ما ترفع key.pem ولا cert.pem.
