# RANK UP — O Sistema de Oodeus

[![RANK UP](https://img.shields.io/badge/RANK%20UP-1.16.15-4fc3f7?style=for-the-badge)](https://github.com/oodeus369-byte/rank-up)

Plugin Obsidian que replica o ecossistema do dashboard do Notion (`Oodeus DB`) em uma única interface, com gamificação estilo Solo Leveling.

**Código:** https://github.com/oodeus369-byte/rank-up (público — contribuições e sugestões são bem-vindas).

> **Nome no Obsidian:** o plugin passou a se chamar **RANK UP** na v1.6.6. O `id` interno continua `rastreador-odeus` (mudá-lo quebraria a pasta/config). Se a interface ainda mostrar "Rastreador de Hábitos", desabilite e habilite o plugin em Configurações → Plugins comunitários, ou reinicie o Obsidian — o nome antigo fica na memória até o recarregamento.

## Cadeia de dados (o que foi replicado)

```
Hábitos (diário, 10 hábitos)
   ↓  marcação diária / contador
Tarefas de Hábitos  →  Quantidade (Calistenia 24, Bíblia 66, Estudo 375...), XP, Level
   ↓
Metas  →  Qtd. Meta, Mês/Ano, Progresso, Recompensa
   ↓  vínculo com Projeto
Projetos  →  Área, Prazo, Status, Progresso (média das metas), Vision Board
   ↓  (cadeia rígida: o pilar recebe progresso somente via projetos)
Pilares da Vida  →  Corpo / Mente / Espírito
                    Progresso (média das metas dos projetos) + Status
Treinos A/B/C  →  Diário de treinos alimenta o hábito Calistenia
```

O progresso **não é copiado do Notion**: ele é recalculado a partir dos registros diários.
- Meta: mensal (`Mês = AAAA-MM`). `Qtd. Meta` é o **alvo do mês**; `Qtd. Feito` vem do **contador do hábito vinculado** ou de **lançamentos manuais** (campo `Origem`). Meta atingida quando `feito ≥ alvo`. O mês original do Notion (`03/2026`, com `Qtd. Feito` vazio) ficou em `mesNotion`.
- **Meta final** (opcional): campo `Meta final` (ex.: 300 páginas) com `Data de início`. O plugin soma o `Qtd. Feito` de cada mês desde o início e mostra uma segunda barra no detalhe da meta: `180/300 (60%)` → `🎯 FINALIZADO` quando batido. Ex.: 3 páginas/dia → 90/mês → 300 em ~100 dias. `0` = sem objetivo final.
- **Conversão da frequência em alvo mensal:** ao editar a frequência de um hábito, as metas vinculadas recebem automaticamente: 1×/semana → 4, 2× → 8, 3× → 12, 4× → 16, 5× → 20, 6× → 24, 7× → 28, diário → 30, mensal N → N. Se o hábito tiver **Quantidade por dia** maior que 1 (ex.: 1000 passos), esse valor multiplica o alvo: 1000 × 30 = 30.000 no mês. Alvos digitados manualmente na meta são preservados (`qtdMetaAuto: false`). Metas com origem manual não são alteradas.
- **Contador editável:** no hábito do tipo contador, clique no número do meio para digitar a quantidade do dia direto (ex.: 1000 de uma vez). Os botões `+`/`−` somam/subtraem uma **Quantidade por dia** por vez.
- Projeto: média das metas vinculadas.
- Pilar: média do **progresso dos projetos vinculados**, cada projeto com peso 1; status por limiar configurável (padrão: ≥70% equilíbrio, ≥40% atenção, abaixo = desequilíbrio). Em **Ajustes** você pode trocar a base do status para **Hábitos de hoje** (feedback imediato).

## Painel e abas

**Pilares da Vida é um painel fixo no topo**, não uma aba: ao abrir o plugin você bate de cara com Corpo, Mente e Espírito (status e progresso). Clique num pilar para entrar nos detalhes — metas, projetos, vínculos — e use **← Voltar** para sair.

**Como ler os dois números do pilar:** o **% grande** é o *status do pilar* — por padrão, o **progresso das metas** que chegam pelos projetos (cadeia hábitos → metas → projetos → pilar). Em Ajustes você pode trocar a base para "Hábitos de hoje" (feedback imediato). O **% pequeno** é o complemento: no modo padrão mostra `hoje: X/Y hábitos`; se você trocar a base para "Hábitos de hoje", ele passa a mostrar `metas: N%`. Assim os dois números nunca ficam repetidos — um mostra a caminhada, outro mostra o dia. Ambos têm `title` (tooltip) e legenda fixa no painel.

Abas:

- **Hoje** — vira a **⚔ Quest Diária** quando o Sistema está ativo: anel de progresso, `feitos/total`, XP ganho no dia, itens da quest agrupados por pilar, atalhos de treino/avaliação e status dos pilares. Completar todos os itens vale o bônus da quest.
- **Hábitos** — todos os hábitos com acumulado, sequência atual/recorde e histórico recente; criar/editar/excluir.
- **Metas · Portões** — cada meta é um **portão**: o **rank** (E→S) vem da Qtd. Meta, o selo mostra **FECHADO / ABERTO / CONQUISTADO** e conquistar vale XP. Visão geral agrupada por projeto. **Clique numa meta** para abrir o detalhe: definição (origem, hábito, alvo, mês, projeto, tipo, recompensa), acompanhamento dia a dia do mês, lançamentos manuais e botões de editar/lançar/abrir projeto/excluir. O pop-up também traz um quadro **🗓 Histórico mensal** (recolhível), com os meses já passados agrupados por ano, mostrando `feito/alvo (%)` e o selo **✅ BATIDA** ou **❌ NÃO BATIDA** de cada mês. Ele é lido dos registros diários, então não depende do `Mês` atual da meta.

No **fim do pop-up**, três gráficos **individuais daquela meta**, cada um no seu quadro recolhível (`<details>`): **mensal** (12 meses), **bimestral** (6 bimestres) e **trimestral** (4 trimestres) — todos com o **mesmo formato**: linha com área preenchida, colorida por tendência (🟢 sobe / 🔴 desce / 🟡 estável), linha tracejada no alvo (100%), ✓ nos pontos onde a meta foi atingida, setas ▲/▼ entre períodos e ponto atual destacado. O cabeçalho de cada quadro já mostra o valor e a seta; o mensal abre por padrão. Não há gráfico agregado de todas as metas, nem pizza/barras.
- **Projetos · Missões Principais** — agrupados por pilar (💪 Corpo / 🧠 Mente / 🧘 Espírito; projetos sem pilar vão em "Sem pilar"), cada cartão com **chip da missão** (rank E→S e recompensa em XP). **Clique num projeto** para abrir o detalhe: status automático (🏁 Concluído / ⚠ Atrasado / Em andamento / Não iniciado), dias restantes, comparação **tempo decorrido × progresso** (selo "✅ No ritmo do prazo" ou "⚠ Atrás do prazo"), definição, dropdown **Pilar vinculado** (troca o vínculo sem precisar ir ao pilar), metas clicáveis e os **três gráficos de linha** (mensal/bimestral/trimestral) no mesmo formato dos gráficos de metas, medindo a média do progresso das metas do projeto em cada período.
- **Treinos** — réplica da página do Notion: Diário de Tarefas (39 registros, com filtros A/B/C), Grupos Musculares (12, clicáveis — abrem os exercícios do grupo, com imagem anexável), Treinos A/B/C, biblioteca de Exercícios (15, com campo **Treino responsável** A/B/C — ao criar/editar, o exercício entra automaticamente na ficha escolhida — e botões **📷 Anexar imagem**, **🎬 Anexar vídeo** e **🔗 Adicionar link** no formulário) e Avaliação Corporal (25, em **galeria**: foto em cima, legenda com título e todas as informações — data, peso, PGC, gordura, IMC e status — uma por linha; clique abre detalhe com capa + várias imagens; o formulário de nova/edição tem botões **📷 Anexar capa** e **＋ Anexar imagem** — as demais imagens ficam em miniatura e podem ser removidas). **Clique num dia do diário** para abrir o registro com todos os campos, os exercícios da ficha e os hábitos marcados naquela data; botões de editar, abrir dia no Rastreador, abrir ficha e excluir.
- **Histórico** — calendário mensal **com setas ‹ › para trocar de mês** (clique num dia abre o dia), **estatísticas do mês em foco** com **rank do mês** (S/A/B/C/D/E pela conclusão média) além de conclusão, melhor sequência 🔥, metas batidas, treinos, dias registrados e XP — cada card explica o que é no tooltip — e **histórico por hábito com janela navegável** (setas ‹ › andam na tabela e o botão *hoje* volta para os últimos N dias; dias sem o hábito programado ficam apagados).
- **Ajustes** — organizado em seções: **Cálculo** (limiares, base do status do pilar, meta semanal padrão), **Histórico** (dias da tabela, 7–60), **O Sistema** (atalho do Status do Jogador, Loja, nome/avatar do jogador, ativação, valores de XP, som e imagem de fundo), **Dados e backups** (backup manual, export/import JSON, nota Markdown, reset, backup automático) e **Sobre**.

## O Sistema (gamificação estilo Solo Leveling)

Uma faixa holográfica **◈ O SISTEMA** fica no topo do painel, acima dos Pilares, com **JOGADOR · rank (E→Monarca) · Nível · barra de XP · pontos disponíveis** e o botão **Status do Jogador**. Tudo é calculado dos seus registros — nada precisa ser digitado.

- **XP:** cada hábito concluído no dia vale `xpHabito` (padrão 10), completar a **quest diária** inteira vale `xpQuest` (padrão 50) e cada **portão (meta) conquistado** vale `xpMeta` (padrão 100). O XP herdado do Notion continua contando como base. Os três valores e o on/off do Sistema ficam em **Ajustes → O Sistema**.
- **Nível:** 100 XP para o nível 2, e +50 por nível seguinte (100/150/200/…). Cada nível concede **3 pontos de atributo**.
- **Rank:** E (1–9) → D (10–19) → C (20–29) → B (30–39) → A (40–49) → S (50–59) → Ranque Nacional (60–79) → **Monarca das Sombras** (80+).
- **Atributos** (no Status do Jogador): 💪 Força, ❤️ Vigor, 🧠 Inteligência, 👁️ Percepção, 🔥 Vontade, ✨ Fé — base 5 + pontos investidos + bônus do pilar (a cada 10% de progresso do pilar = +1). Os pontos se gastam com o botão `+`.
- **Quest Diária (aba Hoje):** os itens do dia são os itens da quest; o card mostra `feitos/total`, XP do dia e o aviso de faltantes. Ao completar tudo, o Sistema confirma o bônus.
- **Portões (aba Metas):** rank do portão pela Qtd. Meta (≥30 D, ≥60 C, ≥150 B, ≥300 A, ≥500 S) e selo FECHADO/ABERTO/CONQUISTADO.
- **Notificações do Sistema:** janela holográfica `[ NOTIFICAÇÃO DO SISTEMA ]` ao subir de nível (LEVELUP!), subir de rank (RANK UP!), completar a quest do dia e desbloquear **títulos** — 19 conquistas (🔰 Iniciado, 🔥 Persistente, ⚔️ Inabalável, 🎯 Caçador de Metas, ⚡ Ascendente, 🌟 Veterano, 👑 Elite, 💠 Lenda, medalhas de rank, 🏋️ Guerreiro, 💀 Lenda da Calistenia, 📐 Observador, 🗡️ Caçador de Missões, 🐉 Domador de Dragões…). O Status do Jogador mostra os títulos obtidos e os trancados com `???:`.
- **Missões Principais (Projetos):** cada projeto é uma missão com **rank E→S** (pelo número de metas: 1–2=E, 3=D, 4–5=C, 6–7=B, 8–9=A, ≥10=S) e **recompensa em XP** (100 + 100×rank: E=100 … S=600) que entra no XP total quando a missão chega a 100%. O Sistema notifica `MISSÃO CONCLUÍDA` e há títulos 🗡️ e 🐉 para concluí-las.
- **Curva de nível:** dentro do **Status do Jogador**, um gráfico de linha neon com sua subida de XP/nível mês a mês (com tooltip por mês e o nível atual destacado em dourado).
- **Rank do mês (Histórico):** o mês em foco recebe um selo de rank pela conclusão média — S ≥95%, A ≥85%, B ≥70%, C ≥55%, D ≥40%, E <40%.
- **Portão de Treino (Treinos):** banner no topo da aba indicando o portão do dia — 🟠 **FECHADO/pulsante** quando não há treino registrado hoje (com chamada "REGISTRE O TREINO DE HOJE") ou 🟢 **ABERTO** quando já registrou; traz também treinos nos últimos 7 dias e a sequência 🔥.
- **Moedas 🪙 e Loja do Sistema:** a faixa mostra seu saldo — **1 moeda a cada 10 XP** acumulados + bônus de baús/chefões/missões secretas − compras. O botão **🪙 Loja** abre a loja: cadastre recompensas reais (filme, lanche, jogo…) com preço em moedas e resgate quando quiser. O XP nunca é gasto — só as moedas.
- **Baú da Quest Diária (aba Hoje):** ao completar a quest, o card **🎁 BAÚ DA QUEST** libera; abrir sorteia **moedas (20–50)** ou um **prêmio da loja** (fica em "Prêmios de baú" para resgatar grátis).
- **Chefão Semanal (aba Hoje):** toda semana nasce um chefão (GOLEM DE PEDRA, REI GOBLIN, HIDRA DAS SOMBRAS…) com **barra de vida** — o dano é o **XP da semana** (segunda a domingo). Derrubar vale **+50 🪙**; não derrubar até domingo ele **volta com 25% mais vida** (até ×3, acumulando o aviso "×N mais forte").
- **Missão Secreta (aba Hoje):** todo dia o Sistema sorteia **uma missão oculta** pela data (registrar treino, abrir uma aba, visitar o Status, completar a quest…); concluir avisa `MISSÃO SECRETA CONCLUÍDA` e vale **+25 🪙**.
- **Trilha de Ranks (Status do Jogador):** os 8 ranks num trilho horizontal — os alcançados acendem, o atual pulsa em dourado.
- **Relatório semanal:** todo **domingo** o Sistema entrega um resumo (XP da semana, nível, melhor sequência, chefão e saldo de moedas).
- **Aura do Rank (banner):** a faixa ganha uma aura que muda de cor com o rank (cinza E → azul D/C/B → violeta A → vermelho S → dourado Nacional → roxo Monarca pulsante).
- **Nome e avatar do Jogador:** em **Ajustes → O Sistema → Jogador** defina nome e emoji — aparecem no banner e no Status.
- **Efeitos sonoros:** sons sintetizados (level up, rank up, quest, compra, baú, chefão) via Web Audio — sem arquivo e sem internet; ligue/olume em **Ajustes → O Sistema → Som**.
- **Nível por pilar:** cada pilar do banner ganha um selo **`NV X`** (área de treinamento) — sobe a cada 10% de progresso do pilar (máx. 10), com tooltip mostrando quanto falta; o detalhe do pilar mostra o nível grande com o bônus de atributo correspondente.
- **Desligar:** Ajustes → O Sistema → desmarcar "Ativar o Sistema" — as abas voltam ao formato sem gamificação, sem perder dados.

### Aparência (tema próprio do plugin)

O plugin tem **tema escuro próprio, independente do tema do Obsidian** — mesmo com tema claro instalado, por dentro tudo é azul-escuro holográfico (variáveis de cor reescritas dentro da view, mais o `color-scheme: dark`).

- **Parede de fundo:** gradiente escuro com brilho em cima/embaixo e **matriz de pontos** azuis no estilo janela do Sistema. Em **Ajustes → O Sistema → Aparência** dá para escolher uma **imagem de fundo própria** (copia para `Mídias/Imagens`) ou remover — a imagem fica sob um véu escuro para o conteúdo continuar legível.
- **Cards = painéis do Sistema:** borda azul neon, **cantos decorados** (colchetes L), título em fonte mono com `[ COLCHETES ]` maiúsculo e brilho no hover; os cartões clicáveis sobem 2px ao passar o mouse.
- **Animações:** barra de XP pulsando, botões do Sistema com pulso de brilho, notificações com fade, selo ✓ da quest completa com "pop" e abas ativas com texto neon.
- **Overlay de LEVEL UP:** ao subir de nível, uma tela inteira com `LEVEL UP!` em brilho pulsante, o nível em dourado e o rank — desaparece sozinha em ~2,5 s.
- **Portal:** a meta conquistada ganha um selo de portão com brilho dourado/azul deslizante (efeito de portal abrindo).
- Fonte: **mono do sistema** (`--font-monospace`) nas interfaces do Sistema — sem dependência de internet.

## Comandos

- `Rastreador de Hábitos: abrir`
- `Rastreador de Hábitos: registrar treino`
- `Rastreador de Hábitos: exportar nota do dia`

## Calendário integrado (Full Calendar Remastered)

No fim da aba **Hábitos** há um calendário mensal com **grade própria**, lido diretamente dos registros do plugin — por isso as marcações aparecem no dia correto imediatamente.

- Cada dia mostra `feitos/programados`, cor crescente (vazio → parcial → completo) e 🏋 quando há treino. Navegue pelos meses com `‹` / `›`.
- **Clique num dia** abre um pop-up com os hábitos feitos e não feitos naquele dia, agrupados por pilar, mais os treinos; o botão **Abrir este dia no Rastreador** leva à aba Hoje naquela data.
- O plugin também gera `Rastreador de Hábitos/habitos.ics` com um evento por dia (hábitos concluídos + treinos). Na primeira conexão, ele pede autorização via `PublicAPI.requestAccess` e cria a fonte ICS `ical_rastreador_habitos` com o nome **Hábitos** no Full Calendar; o token fica em `settings.fcToken`.
- Botões: **Sincronizar .ics** (reescreve o arquivo e força a recarga do FCR) e **Abrir no Full Calendar** (calendário completo, com seus compromissos).

O embed `fc-calendar` dentro de uma view customizada não renderiza de forma confiável — por isso a grade do painel é própria, enquanto o Full Calendar continua sendo o destino externo dos eventos.

## Plugins que trabalham em conjunto com o RANK UP

> **Nenhum deles é obrigatório.** O RANK UP funciona sozinho (hábitos, metas, projetos, treinos e toda a gamificação). Estes plugins apenas ligam recursos extras — sem eles, você só perde a Quest de Tarefas do calendário e a ponte do TaskForge.

- **📅 Full Calendar (Remastered)** — o RANK UP lê as tarefas da Agenda pela API: a Quest de Tarefas aparece na aba Hoje (inclusive tarefas recorrentes, em cada data certa) e cada conclusão soma XP no jogo. A conexão é feita pelo botão na própria Quest de Tarefas (primeira vez pede autorização; token em `settings.fcToken`).
- **✅ TaskNotes** — é onde você cria as suas tarefas, inclusive as recorrentes. Com a Agenda do TaskNotes visível no Full Calendar, o RANK UP importa as tarefas e contabiliza as concluídas.
- **🗂 TaskForge (ponte)** — opcional: o RANK UP mantém o arquivo `TaskNotes/Tasks/TaskForge - Tarefas.md` só com a Quest Diária (hábitos); a sincronização de volta também vale só para hábitos.
- **📦 BRAT** — serve só para instalar/atualizar o RANK UP pelo GitHub ([oodeus369-byte/rank-up](https://github.com/oodeus369-byte/rank-up)); ele não entra no jogo.

## Como os números são calculados

- **Hábitos não são recriados todo dia:** a lista é fixa (10 hábitos do Notion) e se repete em qualquer data. O registro diário é criado automaticamente na primeira marcação daquele dia.
- **Frequência (por hábito):** em Hábitos → ✎ cada hábito tem `Frequência` = `Todos os dias`, `N× por semana` ou `N× por mês`, com `Vezes` e `Dias da semana` opcionais (`0=dom, 1=seg… 6=sáb`; vazio = distribuição automática: 2× → seg/qui, 3× → seg/qua/sex, 4× → seg/ter/qui/sex). O anel de "Hoje" e a sequência contam só os dias programados; hábitos fora do dia aparecem esmaecidos, mas podem ser marcados à parte. `Qtd. Meta` das metas vinculadas é ajustada automaticamente pela conversão ×4 (diário → 30, 3×/semana → 12 etc.; veja acima).
- **Qtd. Feito (aba Hábitos):** contador da tarefa de hábito. Soma o valor original trazido do Notion (ex.: Calistenia 24, Bíblia 66, Estudo 375) com cada marcação feita aqui. Desmarcar subtrai; contadores `+`/`−` somam a diferença real. Registrar um treino também conta como Calistenia.
- **Sequência:** dias consecutivos com marcação, e o recorde histórico.
- **Tarefas → Metas:** `Qtd. Feito ÷ Qtd. Meta` dentro do **mês da meta**. Se `Origem = hábito`, conta as marcações/contador daquele mês; se `Origem = manual`, soma os lançamentos feitos pelo botão **＋ Lançar**.
- **Projetos:** média das metas vinculadas. **Pilares:** média do **progresso dos projetos vinculados** — cada projeto pesa 1, independentemente de quantas metas tenha (cadeia rígida; vínculos diretos de meta não são usados). Exemplo: projeto A com 0% e projeto B com 100% → pilar com 50%, mesmo que A tenha 5 metas e B só 1. Projetos sem metas ficam de fora da média.
- **XP e Level (Sistema):** o XP total = base do Notion + `xpHabito` por hábito concluído em cada dia + `xpQuest` por dia com a quest completa + `xpMeta` por portão conquistado. É recalculado dos registros (desmarcar desfaz o XP). O campo `Level` antigo do Notion virou apenas histórico — o nível agora vem do XP.

## Mídias e anexos

- Em qualquer campo de texto dos formulários, digitar **`[[`** abre um seletor com busca e miniaturas das fotos (`Mídias/Imagens`) e vídeos (`Mídias/Vídeos`) do cofre; clicar insere `[[arquivo]]`.
- Os botões **📷 Anexar foto** e **🎬 Anexar vídeo** copiam o arquivo escolhido para essas pastas (criadas automaticamente) e guardam a wikilink.
- Grupos musculares, exercícios e avaliações corporais aceitam imagem. O detalhe de cada um mostra a mídia com prévia (imagem ou player de vídeo).

## Histórico de versões

- **1.15.2** - **Capas sem corte:** as imagens dos pilares (e as de metas/projetos/detalhes) agora usam `object-fit: contain` com altura automática — a imagem inteira aparece, sem corte e sem distorção, com teto de altura (160px no banner/cards, 320px no detalhe) e fundo escuro preenchendo as laterais.
- **1.15.1** - **Botões de capa visíveis no formulário:** correção da 1.15.0 — os botões 📷/⊘ ficavam num modal escondido atrás do `FormModal` e não apareciam nem ao criar nem ao editar. Agora tudo está no **mesmo modal**: seção "Capa do pilar (imagem ou GIF animado)" com prévia, anexar (com reabertura mostrando a capa) e remover — inclusive ao **criar** pilar novo (objeto provisório removido ao cancelar sem capa, sem ficar órfão).
- **1.15.0** - **Capa por pilar (imagem ou GIF):** o formulário de editar pilar ganhou prévia da capa e botões **📷 Anexar/trocar capa** e **⊘ Remover capa** — aceita JPG/PNG/WEBP/SVG e **GIF animado**. A capa aparece fixa no topo do card do pilar no banner (aba Hoje) e no detalhe do pilar. Pilar novo salva primeiro e a capa é anexada ao editar (mesmo padrão de metas/projetos).
- **1.14.11** - **Vínculo hábito↔meta corrigido:** ao salvar um formulário, o plugin agora lê o valor atual direto do controle (dropdown/campo), e não só o evento `onChange` — que no celular podia não disparar, salvando a meta como manual/sem hábito. Editar uma meta também sincroniza `tarefa.metaIds` e `projeto.metaIds` nos dois sentidos.
- **1.14.10** - **Auditoria com correções:** confirmações de excluir/resgatar/redefinir saíram do `confirm()` nativo (pouco confiável no celular) para um modal próprio do Sistema; importação de JSON agora valida os tipos antes de trocar os dados; avaliações antigas sem id ganham id na migração (excluir uma não apagava as vizinhas por engano).
- **1.14.9** - **Barra da Missão Secreta zerada até concluir:** o card resumido marcava 10% mesmo com a missão pendente; agora é 0% até concluir (100% ao concluir) — missão secreta é tudo ou nada.
- **1.14.8** - **Exercícios no mesmo estilo Crônica:** a Biblioteca de Exercícios deixou a tabela espremida (observações gigantes) e virou itens da Crônica — nome em destaque, grupos/treino/séries×reps/peso/mídia em chips, observação truncada em 2 linhas (completa no detalhe) e botão × no canto. Clique no item abre os detalhes.
- **1.14.7** - **Diário de Tarefas virou Crônica do Jogador:** coluna (PES) Tarefas removida da tabela (sem utilidade — o campo segue só no detalhe do registro) e a lista virou linha do tempo vertical com nós brilhantes, chips de dificuldade coloridos e rolagem interna. Filtros, clique pra abrir e rodapé de contagem/soma mantidos.
- **1.14.6** - **Rank de Treino no balão azul:** a faixa de avisos do Sistema (frases rotativas no topo) agora inclui o título de treino atual, semanas efetivas e quanto falta pro próximo — além do popup do Sistema que avisa na hora da subida/queda.
- **1.14.5** - **Marcos do Rank de Treino baseados em pesquisa:** os textos de cada título foram ajustados à evidência (inflexão neural→hipertrofia ~3–4 sem.; progresso mensurável ~8–10 sem.; intermediário ~6 meses pelo ACSM; Monarca = 1 ano de base intermediária sólida). Limiares e regra de queda gradual inalterados.
- **1.14.4** - **Pilares só no Hoje + Rank de Treino no topo:** o Painel dos Pilares agora aparece apenas na aba Hoje (as outras abas mostram só o conteúdo delas), e o card do Rank de Treino subiu para o topo da aba Treinos, visível ao abrir.
- **1.14.3** - **Rank de Treino sem letras:** os degraus de treino perderam as letras E/D/C/B/A/S (que já são do rank global do XP) e ficaram só com os títulos próprios — 🌱 Iniciante, 🥋 Aprendiz, 🥊 Lutador, ⚔️ Guerreiro, 🎯 Mestre, 🏆 Lenda, 👑 Monarca. O valor guardado antigo em letra é migrado automaticamente.
- **1.14.2** - **Via de mão dupla no Rank de Treino:** cada rank carrega um bônus de XP (D:+50, C:+150, B:+350, A:+700, S:+1200, Monarca:+2000) somado ao XP total — subindo o rank sobem XP, nível e moedas; caindo, tudo cai junto. E a queda é **gradual**: semana encerrada sem bater a meta desconta 4 semanas efetivas (degrau por degrau conforme o vacilo), sem voltar à estaca zero por um erro só.
- **1.14.1** - **Rank de Treino radical:** trocado o critério — agora vale a **sequência de semanas seguidas** batendo a meta. Semana encerrada sem bater a meta quebra a sequência, o rank volta à estaca zero e o Sistema avisa a queda. O total histórico segue só como informação no card.
- **1.14.0** - **Rank de Treino (calistenia):** novo card no topo da aba Treinos com o rank atual (E → Monarca 👑), barra de progresso e sequência; a escala completa fica escondida e abre ao clicar no card. O rank sobe pelas semanas consistentes acumuladas (semana com a meta de treinos batida) — E:0–3, D:4, C:8, B:16, A:26, S:39, Monarca:52 — e o Sistema avisa ao subir de rank.
- **1.13.4** - **Marcações do TaskForge com o Obsidian fechado:** corrigido — a primeira sincronização ao abrir pulava a importação e sobrescrevia o arquivo, perdendo as marcações offline. Agora a base de comparação é persistida no `data.json` e as marcações feitas no app entram ao abrir.
- **1.13.3** - **Observação dos plugins em conjunto:** novo card no fim da aba Ajustes (e seção no README) listando Full Calendar, TaskNotes, TaskForge e BRAT — deixando claro que são opcionais e o que cada um liga.
- **1.13.2** - **Missão Secreta conclui na hora:** abrir a aba pedida pela missão (ex.: "Abra a aba Treinos") agora conclui a missão na hora, com o aviso e os +25 🪙 — antes a visita era salva, mas a checagem nunca rodava. Registrar treino pelo modal também checa.
- **1.13.1** - **Movimento mais fluido no celular:** a varredura de luz agora anima por `transform` (GPU), a digitação do Sistema foi espaçada e as animações que repintam (`box-shadow`/`filter`) ficam estáticas no celular.
- **1.13.0** - **Adaptação real à tela (correção do 1.12.9):** removido o `overflow-x: hidden` que travava a largura. O `min-width: 900px` saiu do container da tabela e ficou só nas linhas — agora o painel se ajusta ao celular e a rolagem horizontal acontece dentro da tabela, não da página.
- **1.12.9** - **Celular sem arrastar a página:** a rolagem horizontal ficou só dentro das tabelas; títulos e textos longos quebram linha, cards ocupam 100% da largura e o menu virou um painel único com os 7 acessos em grade. Vale para todas as abas.
- **1.12.8** - **Aba Treinos com a cara do Sistema:** cards, tabelas (Diário e Exercícios), filtros, grupos musculares, exercícios, selos e portões agora usam a paleta do tema, com brilho, hover e cabeçalho fixo nas tabelas (rolagem em vez de página infinita).
- **1.12.7** - **Formulários com o mesmo tema:** todos os modais (hábitos, metas, projetos, treinos, avaliações, loja, status) agora recebem a classe do tema escolhido e seguem a mesma paleta da view — antes ficavam presos ao azul antigo.
- **1.12.6** - **Nome no cabeçalho:** o texto "RASTREADOR DE HÁBITOS" foi trocado por **RANK UP** na interface (o `id` interno e os caminhos de arquivos continuam os mesmos, para não quebrar nada).
- **1.12.5** - **Layout reorganizado:** o menu lateral agora fica do lado de tudo desde o topo, com o banner dos Pilares e a fala do Sistema dentro da área do painel (não mais soltos acima do menu). Os cards resumidos perderam os colchetes e o selo sobreposto, viraram 3 por linha e ficaram mais altos.
- **1.12.4** - **Cards resumidos:** a aba Hoje agora abre mostrando só 4 cards compactos — Quest Diária (itens + XP + barra), Quest de Tarefas (XP por conclusão), Chefão Semanal (HP) e Missão Secreta — iguais ao protótipo. Clicar abre o conteúdo completo com "‹ Voltar ao Hoje".
- **1.12.3** - **Cards são acessos de verdade:** clique em Quest Diária, Quest de Tarefas, Chefão Semanal, Missão Secreta ou Itens da Quest para abrir só aquele conteúdo, com botão ‹ Voltar ao Hoje. A numeração foi removida — não era isso que você queria.
- **1.12.2** - **Protótipo aplicado por completo:** os cards da aba Hoje agora aparecem numerados (01, 02, 03, 04) e as barras de progresso preenchem sozinhas ao abrir, iguais ao protótipo.
- **1.12.1** - **O Sistema agora alterna frases:** igual ao protótipo, ele digita uma mensagem, para e passa para outra (quest, Chefão, rank/XP, tarefas do calendário) — antes ficava parado na primeira.
- **1.12.0** - **O Sistema ganhou vida:** as abas viraram um **menu lateral de RPG** (⚔️ Hoje, 📜 Hábitos, 🚪 Metas, 🗡️ Projetos, 🏋️ Treinos, 📊 Histórico, ⚙️ Ajustes) com brilho pulsando, ícones flutuando e varredura de luz no item ativo; os cards e a faixa do Sistema também respiram, e agora o **Sistema fala com você** usando seus dados reais (quest diária, rank/nível e HP do Chefão). No celular o menu vira uma barra horizontal. Respeita "reduzir animações" do sistema.
- **1.11.2** - **Contabilização no game:** as tarefas recorrentes concluídas no TaskNotes agora somam **XP de verdade** (valor configurável, padrão 15) no `xpTotal` — entrando no nível, rank e Chefão Semanal, além das moedas que já eran derivadas do XP. Sem duplicação: cada conclusão conta uma vez.
- **1.11.1** - **Data de início correta nas recorrentes:** o TaskNotes grava o início real no `DTSTART` da RRULE, mas o Full Calendar devolve um `scheduled` futuro — o plugin agora prioriza o `DTSTART`, então "limpar o banheiro" começa em 09/12/2026 (e não em 15/03/2027).
- **1.11.0** - **Fim do problema das tarefas que não apareciam:** a busca no Full Calendar deixou de usar uma janela fixa de 30 dias a partir de hoje (por isso nada aparecia quando você navegava para outra data, ex.: 18/01/2027). Agora a janela cobre 1 ano antes a 2 anos depois, e **toda vez que você navegar de data** (setas, campo de data ou botão Hoje) o plugin busca e atualiza as tarefas automaticamente — sem clicar em nada.
- **1.10.1** - Correção da expansão RRULE: a regra vinha dentro de `rawEvent.event` (não `ev.event`), então a expansão não acontecia e só a data-base era usada — por isso "limpar o banheiro" não aparecia no dia 21. Corrigido e validado com os eventos reais do debug (17 entradas, as duas tarefas no dia 21).
- **1.10.0** - **Tarefas recorrentes em cada dia correto:** o plugin agora expande a RRULE do Full Calendar (FREQ=DAILY/WEEKLY/MONTHLY, BYDAY e INTERVAL) e cria uma entrada por ocorrência na Quest de Tarefas — antes usava só a data-base, então "limpar o banheiro" (semanal) não aparecia no dia 21 mostrado no calendário. Agora aparece em todas as segundas da janela, como no app.
- **1.9.9** - Correção final do aviso da Quest de Tarefas (`this.plugin.dados()` → `this.plugin.dados`). Diagnóstico confirmou que o Full Calendar devolve tarefas recorrentes com a data da próxima ocorrência (via RRULE), não com a data de hoje.
- **1.9.8** - **Correção do botão do calendário:** `sincronizarTarefasCalendario`, `registrarTreinoHoje` e `exportarNota` chamavam `this.dados()` (método da view) dentro de métodos do plugin — causando "this.dados is not a function" e impedindo a leitura das tarefas. Corrigido para `this.dados` (propriedade do plugin).
- **1.9.7** - **Botão do calendário com resposta visível:** o clique em "Conectar/Atualizar" agora avisa imediatamente ("⏳ Lendo tarefas do calendário…"), mostra quantas tarefas foram lidas e exibe qualquer erro — antes parecia que o clique não fazia nada.
- **1.9.6** - **Card da Quest de Tarefas sempre visível:** agora o card aparece na aba Hoje mesmo sem tarefas lidas, com botão **🔗 Conectar e atualizar** / **↻ Atualizar do calendário** — antes ele ficava escondido quando o token existia mas a leitura falhava. Diagnóstico ampliado para registrar quando a API do calendário não responde.
- **1.9.5** - Diagnóstico da ponte com o calendário: o plugin agora grava `_rankup-debug-calendario.json` na raiz do cofre com o que a API do Full Calendar devolveu, para investigar por que as tarefas criadas no TaskNotes ainda não aparecem na Quest de Tarefas.
- **1.9.4** - **Correção de carregamento:** o `onload` podia falhar e impedir a ativação do plugin se o Full Calendar estivesse carregando ou o token estivesse inválido (`withToken`, ICS, TaskForge e calendário agora são protegidos por try/catch). O plugin nunca mais deixa de ativar por causa da ponte com o calendário.
- **1.9.3** - **Correção da leitura do calendário:** o `getEvents()` do Full Calendar foi chamado com a assinatura errada (1 argumento em vez de 2) e os eventos vêm aninhados em `.event` — por isso nenhuma tarefa aparecia mesmo com token válido. Corrigido: leitura robusta dos formatos, filtro de conclusão e XP por tarefa funcionando. Token já autorizado é reaproveitado sem pedir de novo.
- **1.9.2** - **Conexão visível com o calendário:** a aba Hoje agora mostra o card **📋 Quest de Tarefas** mesmo sem autorização, com botão **🔗 Conectar ao calendário** (pede permissão ao Full Calendar uma vez e já sincroniza). Também há comando na paleta "Conectar ao Full Calendar" — antes o usuário não achava onde autorizar.
- **1.9.1** - **Mais três temas escuros:** agora são 5 opções em Ajustes → Aparência — ◈ Padrão, ⚫ Abismo (roxo+preto), 🟣 **Necromante** (roxo profundo com brilho violeta), 💙 **Éter Azul** (azul elétrico brilhante) e 🌙 **Crepúsculo** (degrade roxo → azul). Todos mantêm a pegada Solo Leveling com fundo escuro, matriz de pontos e barras brilhantes.
- **1.9.0** - **Tema Abismo + Quest de Tarefas do calendário:** (1) novo tema **⚫ Abismo** — preto profundo com.brilhos roxos/ciano, selecionável em Ajustes → Aparência, sem apagar o tema padrão; (2) tarefas **recorrentes do Full Calendar** (limpar casa, lavar banheiro, louça, quintal...) agora são puxadas via API do app e aparecem na aba Hoje como **"📋 Quest de Tarefas"** — cada conclusão no calendário vale **XP fixo configurável** (padrão 15), somando ao nível, Chefão e moedas. Botão "Atualizar do calendário", comando na paleta e sync automático no load.
- **1.8.8** - **Pilares novos no acompanhamento:** corrigido o ícone/cor de pilares criados pelo usuário (antes aparecia `undefined` no banner, detalhe, tabela e relatório) — agora usam o emoji e a cor escolhidos no formulário. Confirmado que qualquer pilar novo entra normalmente no cálculo de equilíbrio/desequilíbrio, nível e Curva dos Pilares, sem limite de quantidade.
- **1.8.7** - **Pilares em cofre novo:** o plugin instalava zerado e não havia como criar um pilar (bloqueando projetos/hábitos). Agora o banner tem **＋ Novo pilar** e, quando não há nenhum, o atalho **⚡ Criar pilares padrão (Corpo/Mente/Espírito)**; o detalhe do pilar ganhou **Editar/Excluir**; e o formulário de projeto agora tem campo **Pilar** para vincular já na criação.
- **1.8.6** - **Detalhe do hábito no celular:** o nome de cada hábito na tabela "Todos os Hábitos" agora é clicável e abre um card com pilar, tipo, frequência, meta diária, Qtd. Feito, sequência, recorde e histórico dos últimos dias, com botões **✎ Editar** e **Excluir** — antes esses botões ficavam fora da tela no celular.
- **1.8.5** - **Meta semanal de treinos configurável:** o "5 treinos" do Portão deixou de ser fixo — agora você escolhe em Ajustes → Cálculo (padrão 3 = seg/qua/sex; quando evoluir, sobe para 5 ou outro número de 1 a 31). A barra e o texto `X / N treinos` acompanham na hora.
- **1.8.4** - **Avaliação Corporal por ano:** botões de filtro na galeria (anos mais recentes primeiro + "Todos"), cada um com contador de avaliações; padrão = ano mais recente. Restauradas as 25 avaliações que o bug antigo de exclusão tinha apagado (total: 31 avaliações em 2026/2025/2024).
- **1.8.3** - **Exercícios clicáveis no registro:** ao abrir um registro do Diário de Treinos, os exercícios da ficha agora são links (botões `rh-exercicio-linha`) que abrem o detalhe do exercício — com observação, fotos e vídeos — e mostram 📷/🎬 quando há mídia. Antes eram texto simples.
- **1.8.2** - **Duas correções:** (1) excluir uma avaliação corporal apagava **todas** as avaliações com a mesma data — agora compara só pelo `id`, então apaga apenas a que você clicou e mantém as anteriores; (2) **botão de excluir exercício** adicionado na Biblioteca (coluna Ações) e no modal de detalhe — remove da biblioteca e das fichas A/B/C.
- **1.8.1** - **Correção da aba Treinos:** erro de runtime (`const网格` sem espaço) fazia a página parar depois do HUD — mapa, chefão, selos, fichas, diário, biblioteca e avaliação não apareciam. Corrigido e coberto por teste que executa a renderização completa.
- **1.8.0** - **Aba Treinos gamificada:** Portão de Treino com botão de **registro rápido** (um clique registra o treino de hoje **e marca Calistenia automaticamente** — sem precisar marcar depois); HUD com sequência 🔥, XP da semana, treinos no mês e barra do portão; **mapa de calor da semana**; **Chefão Semanal de Treino** (100 de dano por treino, +50 🪙 ao derrotar); **Selos de Treino** (Iniciado, Sequência 3, Semana Perfeita, Mestre) e **rank nas fichas A/B/C**. Diário, grupos, biblioteca e avaliação mantidos.
- **1.7.1** - **Curva dos Pilares no Histórico:** card novo com um gráfico de 3 linhas (Corpo / Mente / Espírito) dos últimos 12 meses, calculado com a mesma cadeia de sempre aplicada mês a mês. Linhas de referência em 100% (alvo), 70% (equilíbrio) e 40% (atenção), legenda com o valor atual de cada pilar.
- **1.7.0** - **Plugin zerado no GitHub:** o código agora instala **sem hábitos, metas, projetos, pilares, registros ou itens de loja** — quem instala monta o próprio ecossistema do zero. Os dados do Oodeus ficam só no `data.json` local e nos backups (o repositório é o plugin, não backup). Seed antigo removido do código.
- **1.6.8** - **Meta atemporal (sem "mês congelado"):** a meta é criada uma única vez e serve para todos os meses — o progresso que vale é sempre o do mês corrente, lido dos registros do hábito. Removida a opção "mês gravado"; pilar, detalhe da meta e status agora são um termômetro do agora (cai quando você para, sobe quando volta, sem precisar criar metas novas).
- **1.6.7** - **Ícone do caçador:** o botão da barra lateral trocou `list-checks` por `swords` (espadas cruzadas), mais alinhado com a cara Solo Leveling do plugin.
- **1.6.6** - **RANK UP:** renamedo para "RANK UP" (nome exibido, ribbon, comando e aba); o `id` interno `rastreador-odeus` foi mantido para não quebrar a pasta/config do Obsidian. Publicação no GitHub.
- **1.6.5** - **Checkbox desmarcável:** corrigido o "travamento" do ✓ dos hábitos — o `salvar()` reimportava a marcação antiga do arquivo do TaskForge e re marcava o hábito. Agora só são importadas as marcações que mudaram de verdade no app desde a última escrita do plugin (linha de base `_tfUltimoConteudo`); desmarcar no Rastreador vale, e marcar no app continua importando.
- **1.6.4** - **Só a Quest Diária no TaskForge:** metas, projetos e treino foram removidos do arquivo (o app mostrava títulos esquisitos); o marcador de conclusão virou uma tag `#rh-hab-ID-DATA` porque o TaskForge exibia o comentário HTML `<!-- ... -->` como texto no título. Ida e volta dos hábitos mantida.
- **1.6.3** - **Caminho correto do TaskForge confirmado pelo print:** o arquivo passou a ser gravado em `TaskNotes/Tasks/TaskForge - Tarefas.md` — exatamente a pasta "Local do Cofre" configurada no app (`/storage/emulated/0/Obsidian/Oodeus/TaskNotes/Tasks/`). Na raiz do cofre as tarefas não apareciam no celular.
- **1.6.2** - **Arquivo na raiz do cofre:** o `TaskForge - Tarefas.md` passou a ser gravado na raiz (mesma pasta que o TaskForge abre), sem cópia em subdiretório; corrigido o reset e documentado o diagnóstico de sincronização.
- **1.6.1** - **Correção do reset:** redefinir os dados não reaporta mais as marcações antigas do arquivo do TaskForge (o reset agora vale de verdade); documentação de teste do TaskForge.
- **1.6.0** - **TaskForge + capas + avisos temáticos:** ponte com o app TaskForge (`TaskNotes/Tasks/TaskForge - Tarefas.md` — a mesma pasta que o app abre; na raiz do cofre as tarefas não apareciam) em formato Obsidian Tasks em formato Obsidian Tasks: agenda de 7 dias, treino, metas e projetos, com ⏰ horário configurável; marcar um hábito no app registra a conclusão no plugin — ida e volta), **capas nos cards de metas e projetos** (botão 📷 na aba e no detalhe; foto vira imagem no topo, informações abaixo; sem foto o card fica como antes) e **notificações do plugin** com a paleta azul do Sistema (só os avisos deste plugin).
- **1.5.1** - **Tema dos modais**: todos os 16 modais do plugin (formul�rios, detalhes, Loja, Sistema, Ajustes etc.) agora usam a paleta azul do Sistema em vez das cores do tema do Obsidian - classe base `RhModal` no main.js + vari�veis do tema reaplicadas no `styles.css` (t�tulos, campos, bot�es, checkboxes, menus e barras).
- **1.5.0** - **Economia e mundo vivo:** Loja do Sistema com moedas 🪙 (derivadas do XP — o XP nunca é gasto), Baú da Quest Diária (sorteia moedas ou prêmio da loja), Chefão Semanal com barra de vida (dano = XP da semana; falhar = volta mais forte ×1.25), Missão Secreta diária (+25 🪙), Trilha de Ranks no Status, Relatório semanal de domingo, Aura do Rank no banner, nome/avatar do Jogador, nível por pilar (NV X) e efeitos sonoros sintetizados (Web Audio, volume ajustável).
- **1.4.0** — **Missões Principais** (projetos com rank E→S e recompensa em XP + notificação e títulos 🗡️/🐉), **curva de nível** no Status do Jogador, **rank do mês** no Histórico e **Portão de Treino** na aba Treinos (pendente pulsando / aberto com sequência e últimos7 dias).
- **1.3.0** — **Aparência Solo Leveling**: tema escuro próprio independente do tema do Obsidian, parede de fundo com matriz de pontos (e imagem de fundo personalizável em Ajustes), cards como painéis do Sistema com colchetes e cantos decorados, animações (barra de XP, botões, selo da quest), overlay de LEVEL UP em tela cheia e brilho de portal na meta conquistada.
- **1.2.0** — **O Sistema (gamificação estilo Solo Leveling)**: faixa com Jogador/rank/nível/XP nos Pilares, Quest Diária na aba Hoje, Portões nas Metas, Status do Jogador com atributos e 17 títulos, notificações holográficas (LEVELUP!, RANK UP!, quest completa, títulos) e ajustes de XP.
- **1.1.0** — aba Treinos completa (diário clicável, grupos com imagem e multisseleção, exercícios com mídia e vínculo A/B/C, avaliação em galeria); gráficos de linha para metas e projetos; histórico mensal; meta final opcional; seletor de mídia `[[`; abas **Histórico** e **Ajustes** reformuladas (navegação de mês, estatísticas do mês, tabela navegável e seções nos ajustes); formulários de avaliação/exercício com botões de anexar capa, imagens, vídeo e link.
- **1.0.0** — versão inicial: painel de pilares, hábitos, metas, projetos, calendário integrado ao Full Calendar e backups.

## Dados

Tudo é salvo em `data.json` dentro da pasta do plugin. Backups automáticos a cada 10 salvamentos (ou manuais) ficam em `backups/`, com retenção configurável (padrão: 8).

`Exportar nota do dia` grava `Rastreador de Hábitos/AAAA-MM-DD — Rastreador.md` dentro do cofre, com frontmatter e checkboxes — integrável com Dataview.

## Instalação

Copie esta pasta para `<cofre>/.obsidian/plugins/rastreador-odeus/` e habilite em Configurações → Plugins comunitários — ou instale/atualize pelo BRAT a partir de [oodeus369-byte/rank-up](https://github.com/oodeus369-byte/rank-up).

Antes de instalar, veja a seção **Plugins que trabalham em conjunto** acima: Full Calendar, TaskNotes e TaskForge são opcionais, mas é com eles que a Quest de Tarefas do calendário e a ponte da Quest Diária funcionam.
