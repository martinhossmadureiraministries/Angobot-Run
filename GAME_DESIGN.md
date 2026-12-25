# ANGOBOT RUN — Entregas no Cuito

## Conceito

Um jogo de corrida infinita e ação em tela horizontal. O mascote da **AngoBot Digital AO** — o robô de hoodie laranja, viseira escura e fones — está a fazer entregas pelas ruas do Cuito, Bié. Ele corre automaticamente da esquerda para a direita; o jogador salta, baixa a cabeça/desliza, salta duas vezes e ataca robôs descontrolados com energia.

A premissa liga o jogo à marca: a AngoBot entrega tecnologia, apps, sites e encomendas digitais. Cada corrida é uma nova entrega.

## Loop de jogo

1. Correr, recolher Kwanzas e cumprir entregas.
2. Saltar cones, caixas e barreiras.
3. Deslizar por baixo de placas e drones.
4. Atacar robôs terrestres e drones com raios de energia.
5. Bater o recorde de distância para desbloquear zonas.
6. Gastar Kwanzas em skins e poderes permanentes.

## Controlos

| Ação | Teclado | Botão no telemóvel |
|---|---|---|
| Saltar | Espaço / ↑ / W | ↑ Saltar |
| Duplo salto | Premir saltar outra vez no ar | Premir ↑ de novo no ar |
| Baixar / deslizar | ↓ / S (manter) | ↓ Baixar (manter) |
| Atacar | X / J | ⚡ Atacar |
| Pausar | P / Esc | II |
| Som ligado/desligado | M | 🔊/🔇 |

No telemóvel também é possível tocar no lado direito do ecrã para saltar e no esquerdo para baixar temporariamente.

## Obstáculos e inimigos

- **Cone** — salto simples.
- **Caixa / caixa alta** — salto ou duplo salto; pode ser destruída com ataque.
- **Barreira listada** — salto bem calculado ou ataque.
- **Placa suspensa “BAIXA!”** — é preciso deslizar por baixo.
- **Robô descontrolado** — anda em direção ao jogador; salta por cima ou ataca.
- **Drone** — voa à altura da cabeça; desliza por baixo ou ataca.
- Alguns robôs mais resistentes exigem dois impactos.

## Colecionáveis

- **Moeda Kz** — moeda principal; alimenta a carteira persistente.
- **Moeda grande** — vale Kz 5.
- **Célula de energia** — recarrega rapidamente o ataque e soma pontos.
- **Encomenda** — entrega concluída e pontos bónus.
- **Coração/bateria** — repõe energia perdida.

## Progressão

Os dados ficam guardados no dispositivo com `localStorage`: carteira, recorde, skins, poderes, zona e som.

### Zonas desbloqueáveis por recorde

1. **Ruas do Cuito** — desde o início; dia claro.
2. **Mercado do Cuito** — 800 m; ambiente de pôr-do-sol.
3. **Noite Digital** — 2.000 m; noite néon, velocidade maior.
4. **Zona Holográfica** — 4.000 m; ambiente futurista e maior desafio.

### Skins

- **Entregador** — incluída; pose oficial a correr com encomenda.
- **Campeão** — Kz 250; pose com troféu.
- **Construtor** — Kz 450; capacete de obra e blueprint.
- **Anunciador** — Kz 700; megafone e ataque em onda sonora.

### Poderes

Até 3 poderes podem ficar ativos ao mesmo tempo:

- **Escudo Beta** — absorve um impacto por corrida.
- **Super Molas** — saltos mais altos e duplo salto mais forte.
- **Ímã de Kwanzas** — moedas próximas voam até o AngoBot.
- **Bateria Extra** — começa com +1 coração.
- **Raio Duplo** — dispara dois raios.

## Direção de arte

- Paleta da marca: azul-marinho, laranja, ciano e dourado.
- Fundo urbano com parallax: montanhas, edifícios, letreiros “ANGOBOT”, “CUITO”, “BIÉ”, postes e estrada.
- O mascote usa recortes transparentes reais do arquivo oficial da AngoBot no Google Drive.
- A pose principal é a de entregador a correr; salto, deslize e corrida são reforçados por inclinação, compressão/esticamento, pó da corrida e linhas de velocidade.

## Próximas ideias

- Missões diárias de entrega para distritos específicos do Cuito.
- Níveis curtos com meta de entregas, além do modo infinito.
- Chefe final: RoboMax descontrolado no fim de cada zona.
- Editor de combinações de skin + acessórios desenhados sobre o mascote.
- Sons e música chiptune originais em ficheiros de áudio.
- Recordes locais por zona e ecrã de conquistas.
- Pacote Android assinado para publicação (AAB) e futuramente iOS com Capacitor.

## Privacidade e justiça

Não há anúncios, compras reais nem recolha de dados. O progresso é local e as moedas são apenas para progressão dentro do jogo.
