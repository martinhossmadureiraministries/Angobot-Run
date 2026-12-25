# Angobot-Run

**ANGOBOT RUN — Entregas no Cuito** é um jogo de corrida infinita e ação para Android, protagonizado pelo mascote oficial da **AngoBot Digital AO**.

O AngoBot corre automaticamente pelo Cuito, Bié, enquanto o jogador:

- salta cones, caixas e barreiras;
- faz **duplo salto**;
- baixa/desliza por baixo de placas e drones;
- ataca robôs descontrolados com energia;
- apanha Kwanzas, células de energia, corações e encomendas;
- desbloqueia **zonas**, **skins** e **poderes**.

## Jogar no navegador

```bash
npm start
```

Depois abre `http://localhost:5173` no navegador. Para jogar num telefone na mesma rede, usa o endereço local do computador e roda o telefone para horizontal.

> Nota: o comando acima usa o servidor estático do Python. Se preferires, serve a pasta `www/` com qualquer servidor estático.

## Controlos

- **Espaço / ↑ / W** — saltar; premir outra vez no ar para duplo salto
- **↓ / S** — baixar/deslizar
- **X / J** — atacar
- **P / Esc** — pausar
- **M** — som ligado/desligado
- No Android: botões **Baixar**, **Atacar** e **Saltar**

## Estrutura

```text
www/                 Jogo web (HTML/CSS/JavaScript + assets)
www/assets/          Recortes transparentes otimizados do mascote
capacitor.config.json Configuração Capacitor
android/             Projeto Android gerado pelo Capacitor
.github/workflows/   GitHub Actions para compilar o APK
GAME_DESIGN.md       Documento de design, progressão e roadmap
```

## APK Android com GitHub Actions

O projeto usa **Capacitor** para empacotar o jogo web como app Android nativa instalável.

Fluxo automático:

1. Faz push para o GitHub.
2. O workflow **Build Android APK** instala Node/Java, sincroniza o Capacitor e executa `./gradlew assembleDebug`.
3. Na execução do Actions, baixa `Angobot-Run-Debug-APK/app-debug.apk`.
4. Instala o APK no Android e joga.

Para gerar localmente, precisas de JDK 17 e do Android SDK:

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug
```

O APK de debug fica em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Mascote e assets

O personagem usa recortes transparentes do pacote oficial `AngoBot-Ensaio-Mascote-Completo-2026-12-22.zip`, guardado no Google Drive da AngoBot Digital AO. Foram otimizados para WebP em `www/assets/`:

- `entregador.webp` — pose principal a correr com encomenda;
- `campeao.webp` — pele com troféu;
- `construtor.webp` — pele de construtor;
- `anunciador.webp` — pele com megafone;
- `mao.webp` e `presente.webp` — poses auxiliares da marca.

Os ficheiros-fonte completos do Drive não são versionados neste repositório; ficam apenas os derivados otimizados necessários ao jogo.

## Progressão inicial

- Zonas: Ruas do Cuito → Mercado do Cuito (800 m) → Noite Digital (2.000 m) → Zona Holográfica (4.000 m)
- Poderes: Escudo Beta, Super Molas, Ímã de Kwanzas, Bateria Extra e Raio Duplo
- Guardado local: carteira de Kwanzas, recorde, skins, poderes, zona e preferência de som

Consulta `GAME_DESIGN.md` para o conceito completo e próximas ideias.
