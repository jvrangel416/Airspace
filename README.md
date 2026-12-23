# AIRSPACE Field Station — versão 0.2.0

PWA pessoal para visualização de tráfego ADS-B, com interface otimizada para o Galaxy A8 2018.

## Recursos

- Interface escura em tela cheia, com tela inicial de partida.
- GPS do aparelho como centro automático da área monitorada.
- Raio configurável entre 5 e 250 km.
- Visualização Mapa, Radar circular ou Ambos.
- Lista de alvos e detalhes: ICAO24, callsign, altitude, velocidade, proa, razão vertical, distância e marcação.
- Atualização configurável; padrão de 5 minutos.
- Preferências salvas localmente e cache do app shell.
- Proxy Cloudflare com fallback entre ADS-B aggregators.

## Estrutura

- `index.html` — PWA.
- `manifest.webmanifest` — identidade e modo de tela.
- `sw.js` — service worker.
- `icons/` — ícones.
- `worker.js` — Cloudflare Worker multi-provedor.
- `wrangler.toml` — configuração do Worker.

## Publicação

O site deve ser servido por HTTPS. Publique os arquivos estáticos na raiz do GitHub Pages e abra a URL no Chrome do Galaxy A8. Permita localização e escolha **Instalar app** no menu do navegador. Toque em **LIGAR ESTAÇÃO** para iniciar GPS, tela imersiva e Wake Lock quando suportado.

## Cloudflare Worker

O aplicativo usa o endpoint configurado por padrão:

`https://airspace-api.joaovictorprangel.workers.dev`

A rota de dados é `GET /api/flights?lat={latitude}&lon={longitude}&radius={km}`.

O Worker consulta nesta ordem:
1. ADSB.lol (`/v2/point`)
2. ADSB.fi (`/api/v3/lat/lon/dist`)

Airplanes.live não é usado nesta configuração sem chave de API.

O primeiro provedor que responder com JSON válido é usado. O Worker aceita os campos `ac` e `aircraft`, pois as versões atuais das fontes podem usar envelopes diferentes. Se todos falharem, a API retorna HTTP 502 com o estado de cada tentativa. O Worker valida latitude, longitude e raio antes de consultar as fontes. Não é necessário guardar segredos OpenSky para esse fluxo e o navegador nunca recebe credenciais.

### Atualizar o Worker existente

O arquivo `worker.js` é a entrada do Worker e `wrangler.toml` usa o nome `airspace-api`. Se publicar com Wrangler:

```bash
wrangler login
wrangler deploy
```

Se preferir o painel Cloudflare, copie o conteúdo de `worker.js` para o Worker existente `airspace-api` e clique em Deploy. Não crie um Worker novo com nome diferente.

As variáveis OpenSky antigas podem permanecer cadastradas como secrets, mas esta versão não as utiliza.

## Instalação no Galaxy A8

1. Publique a branch de trabalho depois de aprovar as alterações.
2. Abra o GitHub Pages no Chrome do aparelho.
3. Permita o acesso à localização.
4. Instale o app pela opção **Instalar app** ou **Adicionar à tela inicial**.
5. Abra AIRSPACE e toque em **LIGAR ESTAÇÃO**.

O navegador/Android pode manter gestos ou barras do sistema em certas situações. Quiosque absoluto requer gerenciamento nativo do Android.

## Limitações e segurança operacional

AIRSPACE é um visualizador comunitário de dados ADS-B, não um radar primário nem uma ferramenta de controle de tráfego aéreo. Cobertura, identificação e atualização dependem dos receptores e provedores. Não use os dados para navegação, separação de tráfego ou decisões críticas.

## Atribuições

- Leaflet 1.9.4 — BSD-2-Clause.
- CARTO Dark Matter e dados OpenStreetMap — atribuição exibida no mapa.
- ADSB.lol, Airplanes.live e ADSB.fi — fontes comunitárias ADS-B.
