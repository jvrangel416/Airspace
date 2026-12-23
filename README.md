# AIRSPACE Field Station — versão 0.1.0

Aplicação web instalável (PWA) para transformar o Galaxy A8 2018 em uma estação dedicada de visualização de tráfego aéreo ADS-B.

## O que já está implementado

- Interface escura, sem aparência de aplicativo Android convencional.
- Tela inicial de partida e modo imersivo (`display: fullscreen`).
- Solicitação da localização GPS atual e acompanhamento da posição.
- Raio de cobertura ajustável de 5 a 250 km, sempre centrado no GPS.
- Modos Mapa, Radar circular e Ambos.
- Consulta de estados ADS-B do OpenSky Network.
- Filtro circular local após consulta da caixa geográfica da API.
- Lista de aeronaves e painel de detalhes (altitude, velocidade, proa, razão vertical, distância e marcação).
- Atualização configurável, com padrão conservador de 5 minutos.
- Preferências salvas localmente e suporte básico a cache do app shell.
- Proxy Cloudflare Worker opcional para contornar CORS e guardar credenciais fora do telefone.

## Estrutura

- `index.html` — aplicação completa.
- `manifest.webmanifest` — identidade e modo de exibição em tela cheia.
- `sw.js` — cache do app shell.
- `icons/` — ícones da aplicação.
- `worker/worker.js` — proxy opcional para OpenSky.
- `worker/wrangler.toml` — configuração do Worker.

## Importante: a primeira abertura precisa ser por HTTPS

A geolocalização do navegador exige um contexto seguro. Não abra o `index.html` diretamente como arquivo e não use um endereço HTTP simples da rede local. Publique a pasta `airspace_field_station` em um host HTTPS estático (por exemplo, GitHub Pages ou Cloudflare Pages) e abra o endereço no Chrome do Galaxy A8.

### Instalar no Galaxy A8

1. Publique os arquivos desta pasta em uma hospedagem HTTPS estática.
2. Abra o endereço publicado no Chrome do A8.
3. Permita o acesso à localização quando solicitado.
4. No menu do Chrome, escolha **Instalar app** ou **Adicionar à tela inicial**.
5. Abra o ícone **AIRSPACE** pela tela inicial. O manifesto solicita modo `fullscreen` para ocupar a tela como um equipamento dedicado.
6. Toque em **LIGAR ESTAÇÃO**. Isso solicita a tela cheia, mantém a tela acordada quando o navegador suporta Wake Lock e inicia o GPS.

O Android ainda pode mostrar elementos do sistema em gestos de borda, notificações ou situações de segurança. Um bloqueio de quiosque absoluto exigiria gerenciamento nativo do Android; esta PWA busca a experiência imersiva mais próxima sem modificar o aparelho.

## Fonte ADS-B / API

O aplicativo usa o endpoint de estados do OpenSky Network. A resposta inclui endereço ICAO24, callsign, país inferido, posição, altitude, velocidade, proa e razão vertical, quando disponíveis.

A aplicação tenta consultar a API diretamente. Se o navegador bloquear a chamada por CORS, configure o proxy opcional abaixo. O app mostrará o erro e não inventará posições de aeronaves.

### Cota e intervalo

O intervalo padrão é de 5 minutos para conservar créditos. A documentação atual indica uma cota anônima de 400 créditos por dia e 4.000 créditos por dia para usuário padrão autenticado; o custo por consulta depende da área da caixa geográfica. Intervalos de 1 minuto podem consumir a cota mais rapidamente, especialmente se a consulta custar mais de um crédito.

A API pode responder `429` quando a cota termina. Nesse caso, aumente o intervalo e aguarde a renovação da cota. O app não consulta a cada 15 segundos por padrão.

### Configurar proxy Cloudflare Worker (recomendado se houver erro CORS)

O proxy encaminha apenas consultas geográficas `/api/states/all` e adiciona os cabeçalhos CORS necessários para o navegador. As credenciais OAuth2 ficam como secrets no Cloudflare, nunca no celular.

1. Crie uma conta no Cloudflare e instale o Wrangler (CLI oficial):

   ```bash
   npm install -g wrangler
   wrangler login
   ```

2. Entre na pasta `worker` deste projeto:

   ```bash
   cd worker
   ```

3. (Opcional, mas recomendado) Crie uma conta OpenSky e um API client. Configure os dois valores como secrets:

   ```bash
   wrangler secret put OPEN_SKY_CLIENT_ID
   wrangler secret put OPEN_SKY_CLIENT_SECRET
   ```

   Sem esses secrets, o Worker tenta acesso anônimo, sujeito à cota anônima menor.

4. Publique:

   ```bash
   wrangler deploy
   ```

5. O Cloudflare exibirá um endereço semelhante a `https://airspace-field-station-proxy.<sua-conta>.workers.dev`.
6. Abra AIRSPACE no A8, entre em **⚙ Configurações** e cole esse endereço em **Endpoint de dados / proxy**. Salve e toque em **Testar fonte**.

**Segurança:** não cole `client_secret` no HTML, no GitHub ou no campo de endpoint. O código do Worker recebe esses valores exclusivamente como secrets. Para um Worker pessoal, evite divulgar seu endereço e monitore os créditos da API. A versão inicial não implementa autenticação de usuário para o endpoint do Worker.

## Uso e limitações dos dados

- Isto é um visualizador ADS-B baseado em dados recebidos por terceiros, não um radar primário nem um serviço oficial de controle de tráfego aéreo.
- A aeronave precisa transmitir dados compatíveis e estar coberta por receptores da rede. Aeronaves sem posição disponível, baixa cobertura, atrasos de rede ou limitações da fonte podem não aparecer.
- A altitude barométrica, velocidade e proa podem estar ausentes. A lista mostra somente aeronaves com coordenadas válidas dentro do raio configurado.
- O OpenSky informa que seu serviço se destina a pesquisa e usos pessoais/não comerciais; uso comercial exige consentimento/licença. Não use esta aplicação para navegação, segurança operacional, separação de tráfego ou decisões críticas.
- A primeira versão não oferece histórico persistente de trajetórias nem identificação comercial garantida (número de voo, companhia, origem/destino programados).

## Bibliotecas e atribuição

- Leaflet 1.9.4 — https://leafletjs.com/ (licença BSD-2-Clause).
- Mapa escuro CARTO com dados OpenStreetMap — atribuição exibida no mapa.
- OpenSky Network — dados ADS-B/Mode S; consulte os termos de uso e cite a fonte ao publicar resultados.

## Próximas melhorias possíveis

- Histórico de trilhas por aeronave e replay.
- Filtros por altitude, velocidade e categoria de aeronave.
- Alerta visual/sonoro para aeronaves dentro de um raio menor.
- Perfis de raio e preferências de orientação.
- Autenticação opcional do Worker e limite de chamadas por dispositivo.
- APK nativo com modo imersivo/kiosk mais rigoroso, caso seja necessário ocultar totalmente os controles do sistema.
