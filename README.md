# hc-back

Backend Home Control. Użyj Node.js 26.14.0 LTS i npm 11.21.3.

## Development

Skopiuj `.env_example` do `.env` i uzupełnij porty oraz dane bazy. Umieść
`hc-front` obok `hc-back`. Frontend zapisuje wynik kompilacji do `dist/public`.

```sh
npm ci
npm run build
npm start
```

W osobnym terminalu uruchom `npm run dev`, aby TypeScript kompilował zmiany
na bieżąco. Użyj `npm.cmd` w PowerShellu, jeśli uruchamianie skryptów jest ograniczone.
