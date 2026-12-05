# Lights

Jogo de memória feito de luz, sombra e cliques de interruptor.

Puxe a cordinha, observe a sequência em que as lâmpadas acendem e repita. Um erro apaga a luz e encerra a partida. Cada rodada vale 20 pontos e as sequências crescem de 2 até 16 lâmpadas. Puxe a cordinha durante a partida para pausar.

## Rodar com Docker

```bash
docker compose up -d --build
```

Abra <http://localhost:8080>. Para usar outra porta: `PORT=3000 docker compose up -d --build`. Para parar: `docker compose down`.

A tela se adapta a celulares (em pé ou deitado), tablets e monitores.

## Desenvolvimento

Requer Node 22.12 ou mais recente.

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build   # gera dist/
```

## Como funciona

- **Luz e sombra:** shader WebGL2 (`src/render/shader.js`). Cada lâmpada de vidro é translúcida, reflete as vizinhas e projeta uma sombra colorida; acesa, tinge a parede e faz sombras suaves. Sem WebGL2, o jogo usa um visual em CSS.
- **Som:** sintetizado em tempo real com a Web Audio API (`src/audio/switchAudio.js`): interruptor, cordinha, um leve zumbido da rede e o desligamento no fim da partida.
- **Regras:** funções puras em `src/game/rules.js`.

Stack: React 19, Vite 8, Vitest e nginx.
