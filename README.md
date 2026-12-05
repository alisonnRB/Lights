<div align="center">

# 💡 Lights

**Jogo de memória feito de luz, sombra e cliques de interruptor, com iluminação em tempo real em WebGL2 e sons sintetizados no navegador.**

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![WebGL](https://img.shields.io/badge/WebGL2_+_GLSL-990000?style=flat-square&logo=webgl&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio_API-FF6F00?style=flat-square&logo=googlechrome&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Docker](https://img.shields.io/badge/Docker_+_nginx-2496ED?style=flat-square&logo=docker&logoColor=white)

</div>

---

## 🎯 Propósito

O **Lights** é um jogo de memória visual: as lâmpadas acendem numa sequência e o jogador precisa repeti-la. A ideia é exercitar a **memória e a atenção visual** com uma experiência sensorial e relaxante, em vez de botões coloridos genéricos.

Foi também um projeto para explorar o que o navegador consegue fazer sozinho: toda a luz e as sombras são calculadas em um shader, e todos os sons são gerados por código, sem nenhum arquivo de áudio.

## 🎮 Como jogar

Puxe a cordinha, observe a sequência em que as lâmpadas acendem e repita. Um erro apaga a luz e encerra a partida. Cada rodada vale 20 pontos e as sequências crescem de 2 até 16 lâmpadas. Puxe a cordinha durante a partida para pausar.

## ✨ Funcionalidades

- Sequências progressivas de 2 a 16 lâmpadas e **recorde salvo** no navegador.
- **Pausa** pela própria cordinha.
- Interface em **português e inglês** e opção de silenciar o som (as duas escolhas ficam salvas).
- Tela adaptada para celulares (em pé ou deitado), tablets e monitores.
- **Manifest de web app** para instalar na tela inicial.

## 💡 Destaques técnicos

- **Iluminação em tempo real com shader WebGL2** (`src/render/shader.js`): cada lâmpada de vidro é translúcida, reflete as vizinhas e projeta sombra colorida; quando acesa, tinge a parede e gera sombras suaves.
- **Degradação elegante**: sem suporte a WebGL2, o jogo troca automaticamente para um visual em CSS e continua jogável.
- **Som 100% sintetizado** com a **Web Audio API** (`src/audio/switchAudio.js`): clique do interruptor, cordinha, zumbido leve da rede elétrica e o desligamento no fim da partida.
- **Regras do jogo como funções puras** (`src/game/rules.js`), separadas da renderização e cobertas por testes unitários.
- **Testes** de regras e de interface com Vitest e Testing Library.
- **Persistência resiliente**: recorde e preferências no `localStorage`, com fallback silencioso em modo privado.
- **Entrega em produção** como site estático servido por nginx em container Docker.

## 🛠️ Stack

| Camada | Tecnologias |
|---|---|
| Interface | React 19 |
| Gráficos | WebGL2 e GLSL (shader próprio), fallback em CSS |
| Áudio | Web Audio API |
| Build | Vite 8 |
| Testes | Vitest, Testing Library, jsdom |
| Infra | Docker, nginx |

## 🚀 Como executar

### Com Docker

```bash
docker compose up -d --build
```

Abra <http://localhost:8080>. Para usar outra porta: `PORT=3000 docker compose up -d --build`. Para parar: `docker compose down`.

### Sem Docker (Node 22.12+)

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build   # gera dist/
```

## 📁 Estrutura

```
src/
├── audio/        # Sons sintetizados (Web Audio API)
├── components/   # Intro, jogo e cordinha
├── game/         # Regras (funções puras) e layout das lâmpadas, com testes
├── render/       # Shader WebGL2, renderizador e loop de animação
├── i18n.js       # Textos em português e inglês
└── storage.js    # Recorde e preferências no navegador
```

## 👤 Autor

Desenvolvido por **Álison De Rozado Batista**.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/alisonrbatista/)
[![Portfólio](https://img.shields.io/badge/Portf%C3%B3lio-111111?style=flat-square&logo=vercel&logoColor=white)](https://new-portifolio-iota.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/alisonnRB)
