# Changelog — RANK UP

Histórico completo de todas as versões do plugin, da primeira até a atual.

> **Nota sobre o código:** o repositório GitHub (`oodeus369-byte/rank-up`) foi criado na versão **1.6.6**. As versões **1.6.6 → 1.8.5** têm commit e release próprios (é possível comparar o código versão por versão). As versões **1.0.0 → 1.6.5** não têm código no repositório — foram desenvolvidas no cofre local antes do repo existir —, mas estão documentadas aqui para que a evolução possa ser acompanhada.

---

## [1.16.19]
**Ponte do Buff Up por calorias (correção):** o hábito de dieta agora recebe a **soma de kcal do dia** (não a contagem de refeições): `sincronizarBuff` totaliza as calorias por dia, reconcilia pelo delta de kcal já importadas (`buffBase`) e grava esse total no `registroDiario` do hábito — com o hábito como contador e meta igual à meta de calorias do Buff Up (ex.: 2000), o progresso mostra consumido/meta. Editar calorias de uma refeição ajusta o hábito; apagar zera o dia. O status do card **BUFF UP — Dieta de hoje** passou a considerar também a proteína ("✅ calorias e proteína na meta" / "⚠️ proteína abaixo"). Suíte `teste-buff-ponte.js` atualizada para a semântica em kcal.

## [1.16.18]
**Ponte com o Buff Up (dieta):** novo `sincronizarBuff()` lê o `data.json` do plugin Buff Up (`.obsidian/plugins/dieta-odeus/data.json`) a cada 15 segundos (e no carregamento/salvamento), conta os lançamentos por dia e credita no hábito de dieta escolhido (`settings.buffHabito`; vazio = acha pelo nome "Dieta/Alimentação"). Base por dia (`settings.buffBase`) igual às outras pontes: idempotente, editar calorias não muda a contagem, apagar refeição reconcilia o dia. O resumo de hoje (entradas, calorias, proteína, carboidrato, gordura e as metas do Buff Up) fica em `settings.buffResumo` e alimenta o card **🥩 BUFF UP — Dieta de hoje** na aba Treinos (barras por macro, status na faixa/abaixo/acima e botão para abrir o Buff Up). Cartão nos Ajustes (liga/desliga, escolha do hábito, sincronizar agora) e comando "Sincronizar dieta do Buff Up". Nova suíte `teste-buff-ponte.js`.

## [1.16.17]
**Ordem crescente das fichas e selo PORTÃO explicado:** as seções de categoria agora seguem a primeira ficha em ordem crescente (a seção do Treino A aparece antes da do B, e assim por diante; sem categoria continua por último), mantendo as fichas em ordem alfabética dentro de cada seção. O selo 🏅 PORTÃO ganhou tooltip explicando a classificação: ela vem do total de treinos registrados naquela ficha (E = 0, D = 1–2, C = 3–9, B = 10–19, A = 20–49, S = 50+), não da letra do nome — por isso uma ficha nova chamada "Treino D" nasce como Portão E. Suíte `teste-treino-categoria.js` ampliada.

## [1.16.16]
**Categorias livres e treinos em ordem alfabética:** a categoria da ficha virou texto livre (qualquer uma — "Full Body", "Mobilidade", "Upper", a sua) nos formulários de criar/editar, normalizando só as conhecidas ("push" vira Push). As seções são montadas das categorias realmente usadas: Push/Pull/Legs primeiro nessa ordem, depois as demais em ordem alfabética e as sem categoria por último. As fichas aparecem em ordem alfabética pelo nome dentro de cada seção (e nos filtros do Diário e nos seletores de treino), sem alterar a ordem salva nos dados. Suíte `teste-treino-categoria.js` ampliada.

## [1.16.15]
**Editar/excluir ficha e categorias Push/Pull/Legs:** cada ficha de treino ganhou os botões **✎ Editar** (nome, categoria e grupos; nome vazio/duplicado rejeitado) e **× Excluir** (com confirmação avisando quantos registros foram feitos com ela — os registros continuam no Diário/Histórico, a lista de exercícios da ficha é removida e os exercícios da Biblioteca permanecem). As fichas agora são agrupadas em seções **PUSH — empurrar**, **PULL — puxar**, **LEGS — pernas** e **OUTRAS FICHAS**: a categoria é escolhida ao criar/editar (`categoria` salva na ficha) e, nas fichas antigas sem categoria, é inferida pelos grupos (Treino A → Legs, B → Pull, C → Push). Nova suíte `teste-treino-categoria.js`.

## [1.16.14]
**Novo treino (fichas livres):** a aba Treinos ganhou o botão "＋ Novo treino", que cria uma ficha com nome e grupos musculares (ex.: "Treino D", "Pernas", "Full Body") começando zerada (0 treinos, sem exercícios — use "+ Exercício" no card para montar a ficha). Nome em branco ou duplicado é rejeitado. A nova ficha aparece automaticamente na grade de fichas, no seletor de "Registrar treino" e como filtro no Diário de Tarefas (filtros agora são gerados da lista de treinos em vez de A/B/C fixos), e o Diário exibe o nome real da ficha. Nova suíte `teste-novo-treino.js`.

## [1.16.13]
**Pontes prontas para terceiros (Biblioteca e Laboratório de Tesla):** a escolha do hábito destino deixa de depender dos seus nomes/ids. Novo `habitoBiblioteca(d)`: usa o id configurado; se ele não existir mais, procura um hábito com "Leitura/Livro" no nome (mesmo padrão que o Laboratório já fazia com "Estudos e Aprendizados" e que agora também cai no nome quando o id sumiu). Os cartões dos Ajustes mostram o hábito resolvido no seletor e um aviso claro "⚠ Nenhum hábito encontrado..." quando não há destino, em vez de a ponte ficar muda. Assim outra pessoa instala os mesmos plugins (os ids das pastas são fixos: `biblioteca-odeus`, `laboratorio-tesla`) e configura a ponte pela interface, sem precisar recriar hábitos com os mesmos nomes. Suítes da Biblioteca e do Tesla ampliadas.

## [1.16.12]
**Ponte com o Laboratório de Tesla (aulas):** novo `sincronizarTesla()` lê as aulas do Laboratório (`.obsidian/plugins/laboratorio-tesla/data.json`), conta as assistidas (`vista`) que têm `dataConclusao` (carimbada pelo Laboratório ao marcar) agrupadas por dia e soma no hábito de estudos (`settings.teslaHabito`; vazio = acha pelo nome "Estudos e Aprendizados") em `registroDiario[dia][hábito]` — cada aula = +1, então com meta 2 o hábito fecha com 2 aulas no dia. Base por dia (`settings.teslaBase`) igual à da Biblioteca: idempotente, reconcilia dias inteiros que zeram (desmarcar/remarcar aula desconta o crédito antigo), e aulas importadas das notas sem data ficam de fora. Observador automático a cada 15s (o data.json fica em `.obsidian`, sem evento de mudança), cartão nos Ajustes (liga/desliga, escolha do hábito, sincronizar agora) e comando. Nova suíte `teste-tesla-aulas.js`.

## [1.16.11]
**Sino do balanço no cabeçalho:** além do aviso do Obsidian, o cabeçalho do RANK UP (canto superior direito, ao lado da data) ganhou o sino 🔔 **balançando** (`@keyframes rh-sino-balanco`, com respeito a `prefers-reduced-motion`) enquanto houver ano fechado não visto. Clicar no sino abre direto o balanço do ano mais recente não visto (aba Histórico) e marca como visto, aí o sino some. Ele só aparece quando há balanço novo — sem ruído. Suíte `teste-balanco-anual.js` ampliada (sino presente/ausente no cabeçalho e CSS da animação).

## [1.16.10]
**Aviso do balanço anual no ano novo:** quando um ano fecha, o RANK UP avisa (uma vez por sessão, ao abrir) que o balanço está pronto: "🧾 O balanço de ANO está pronto! Veja em Histórico → Balanço anual". O card do ano fechado fica com 🔔 e destaque até o balanço ser aberto (settings `balancoVisto`, marcação ao clicar no card do ano). O aviso só considera anos **anteriores ao atual** (o ano em curso não gera aviso) e não repete para balanços já vistos. Suíte `teste-balanco-anual.js` ampliada.

## [1.16.9]
**Balanço anual com os 3 anos mais recentes:** o card "🧾 Balanço anual" agora mostra só os **3 anos mais recentes**; quando existem mais, aparece o botão "… ver todos os N anos" (reticências de continuação) que revela todos os balanços, e "▴ Mostrar menos" para recolher. Pensando no longo prazo: daqui a 20–30 anos o Histórico não fica com uma lista gigante de anos por padrão. Suíte `teste-balanco-anual.js` ampliada.

## [1.16.8]
**Balanço anual no Histórico:** a aba Histórico ganhou o "🧾 Balanço anual" — um card por ano com dados (`anosComDados`: registros diários, metas, treinos e tarefas do calendário) mostrando XP, dias ativos, metas 🏆/💀 e treinos. Clicar troca a tela (navegação interna, com "← Voltar para o histórico") e abre a vistoria do ano: rank do ano pela conclusão média, conclusão média, XP do ano (`resumoAno` = hábitos por dia + tarefas do calendário + recompensas/penalidades de prazo), dias ativos, metas do ano (pela data de início, com resultado), treinos e melhor mês; gráficos de barras de XP por mês e dias ativos por mês (`barrasDoAno`); e a lista das metas do ano com 🏆 cumprida, 💀 fracassada ou ⏳ em andamento. Tudo derivado dos dados existentes, sem armazenamento extra. Nova suíte `teste-balanco-anual.js`.

## [1.16.7]
**Arquivo de metas vira tela própria:** clicar em "📦 Arquivadas (N)" agora troca a tela dentro da própria aba Metas (não abre mais o arquivo embaixo da lista ativa, que continuava aparecendo). A tela do arquivo (`renderMetasArquivadas`) mostra "← Voltar para as metas" e as metas concluídas agrupadas por ano (pela Data de início), com cada ano aberto por padrão, separadas em 🏆 Concluídas e 💀 Fracassadas. É uma navegação interna do plugin, não uma janela do Obsidian. Suíte `teste-meta-arquivada.js` atualizada.

## [1.16.6]
**Arquivo de metas por ano:** metas concluídas saem da lista principal da aba Metas e vão para um arquivo próprio atrás do toggle "📦 Arquivadas (N)" (não poluem mais as metas em andamento). No arquivo, elas são agrupadas em cards por **ano** (`anoDaMeta`: ano da Data de início, que já marca quando começou; sem ela, o mês, a data de arquivamento ou "sem ano"), com o resumo "X meta(s) · 🏆 N cumprida(s) · 💀 M fracassada(s)". Clicar no card do ano abre e mostra as metas separadas em **🏆 Concluídas** e **💀 Fracassadas**, com cards translúcidos e compactos (progresso, prazo, arquivada em, recompensa/penalidade) que abrem o detalhe completo ao clicar. A lista principal filtra `!m.concluida`. Suíte `teste-meta-arquivada.js` ampliada (agrupamento por ano e interface do arquivo).

## [1.16.5]
**Prazo das metas com recompensa e penalidade:** metas com Prazo final agora têm consequências. Concluir (arquivar) **dentro do prazo** paga uma recompensa: +50 XP e +100 moedas (configuráveis em Ajustes → O Sistema: "XP de bônus por concluir meta no prazo", "Moedas por concluir meta no prazo", "XP perdido por meta vencida"); a recompensa fica gravada na meta (`recompensaPrazo`) e as moedas vão para o caixa da Loja. **Prazo vencido sem conclusão** aplica uma penalidade única de −25 XP (`avaliacaoPrazo` + `penalidadePrazo` gravados na meta, idempotente: roda no carregamento e a cada salvamento, nunca duas vezes) e a meta ganha o selo ⏰ VENCIDA. Concluir atrasada mantém a penalidade e não paga recompensa. O botão **⏳ Renegociar prazo** (card e detalhe) estende o prazo UMA vez sem punição, devolvendo o XP penalizado. Desarquivar remove a recompensa e devolve as moedas. O XP de recompensas/penalidades entra no total do jogador via `xpMetasPrazo(d)` (derivado dos dados, sem saldo paralelo); metas sem prazo (fixas) ficam isentas. Nova suíte `teste-meta-prazo.js`.

## [1.16.4]
**Metas concluídas (arquivamento):** metas agora podem ser concluídas e arquivadas — checkbox "Concluída" no card da meta e toggle "Meta concluída (arquivar)" no detalhe. Ao arquivar, o plugin avalia a meta naquele momento e guarda o resultado: 🏆 CUMPRIDA (sucesso) quando o alvo foi atingido — a Meta final decide quando existe, senão o alvo mensal — ou 💀 FRACASSADA quando não foi. A meta arquivada fica esmaecida, com o título riscado e o selo do resultado, ordenada por último na seção do projeto. Arquivadas saem do progresso: `progressoDasMetas` (usada por `calcProjeto`, `calcPilarNoMes` e `pctProjetoNoPeriodo`) ignora metas concluídas; se todas as metas de um projeto forem arquivadas, ele conta 100%. Desmarcar reativa a meta e limpa resultado/data. Metas fixas continuam normais (campo ausente = ativa). Nova suíte `teste-meta-arquivada.js` (15 checks).

## [1.16.3]
**Desfazer tudo na Biblioteca desconta do hábito:** a ponte só reconciliava dias que ainda tinham sessão; quando todas as sessões de um dia eram desfeitas, o dia sumia da lista e as páginas já importadas ficavam no hábito de leitura (a meta "Leitura de livros" continuava em 100% depois do desfazer). Agora dias presentes em `bibliotecaBase` e ausentes das sessões são zerados: o importado é subtraído do registro diário e a entrada da base é limpa. Ficam protegidos só os dias anteriores à sessão mais antiga, que podem ter saído pelo limite de 500 sessões. Suíte nova `teste-biblioteca-reconcile.js` (casos L e M).

## [1.16.2]
**Progresso mensal x objetivo final nas metas de livros:** o card principal passou a mostrar o progresso do mês (`Qtd. Meta`, ex.: 2 / 3) como em qualquer meta, enquanto o objetivo da janela (`Meta final`, ex.: 1 / 36) aparece na seção "Objetivo final" com o texto `· janela início → prazo final`. Antes o card principal usava a Meta final como alvo, o que confundia com o campo mensal. O detalhe agora lista os livros concluídos no mês e os da janela, separados.

## [1.16.1]
**Livros com data de término mas ainda em leitura não contam:** a contagem de livros concluídos aceitava qualquer nota com `Data de Término` preenchida, mesmo com páginas incompletas (ex.: "Examine as Escrituras" com 103/365 e data de previsão 2026-12-31 aparecia como concluído, somando 2 enquanto a Biblioteca mostrava 1). Agora só conta livro com páginas ≥ total; sem páginas totais, apenas a data explícita vale. `teste-meta-livros.js` ganhou o caso.

## [1.16.0]
**Metas de livros (Biblioteca) com prazo final:** a meta ganhou a origem **"Livros concluídos (Biblioteca)"** e o campo **Prazo final** (`dataFim`, junto da data de início já existente) — a janela `dataInicio → dataFim` é o período contado. Nessa origem o progresso sai dos livros concluídos do cofre (notas `tipo: Livros`, templates ignorados) dentro da janela: conclusão = `Data de Término` da nota ou, se as páginas chegaram ao total e a data está vazia, a data do arquivo (fallback para livros antigos). O alvo é a `Meta final` quando existir (ex.: 36 livros), senão a `Qtd. Meta`. O card mostra a janela (`2026-01-01 → 2027-01-01`), o detalhe lista os livros contados (e quantos ficaram fora da janela), e os gráficos usam os livros por mês. O plugin Biblioteca agora carimba a `Data de Término` ao concluir um livro (e restaura no desfazer), mantendo a fonte da verdade na nota. Nova suíte `teste-meta-livros.js`.

## [1.15.5]
**Ponte da Biblioteca automática:** antes a importação só acontecia ao abrir o RANK UP ou ao interagir com ele (cada salvamento). Agora um observador periódico (`registrarObservadorBiblioteca`, a cada 15 segundos via `registerInterval`) lê o `data.json` da Biblioteca e, assim que o conteúdo muda (páginas registradas, desfeitas, outro livro), chama a sincronização sozinho — você não precisa clicar em nada. O `data.json` fica em `.obsidian` (pasta oculta, sem evento de mudança do cofre como o arquivo do TaskForge), por isso a verificação periódica em vez de evento; o arquivo é minúsculo e a leitura é local, custo desprezível. `verificarBiblioteca()` é uma passada isolada (memoriza a primeira leitura, importa só quando muda) e o `sincronizarBiblioteca()` atualiza a memória do observador a cada leitura, sem reimportações. Ajustes: cartão da Biblioteca atualizado (texto de sincronização automática). Suíte `teste-biblioteca.js` ampliada com os casos do observador (22 checks).

## [1.15.4]
**Ponte com a Biblioteca (páginas lidas):** novo `sincronizarBiblioteca()` lê as sessões de leitura gravadas pelo plugin Biblioteca (`.obsidian/plugins/biblioteca-odeus/data.json`), agrupa as páginas por dia **local** (as sessões gravam ISO em UTC) e soma no hábito de leitura (`settings.bibliotecaHabito`, padrão `leituraLivros`) em `registroDiario[dia][hábito]` — o hábito fica marcado junto, sem você ter de marcar e digitar as páginas de novo. A base `settings.bibliotecaBase` (total já importado por dia) torna a importação idempotente: sincronizar de novo não duplica, desfazer na Biblioteca desconta aqui também, e dias que saíram da lista de sessões (limite de 500) não são descontados. Roda no carregamento, a cada salvamento, pelo cartão novo em Ajustes (liga/desliga, escolha do hábito, "Sincronizar agora") e pelo comando "Sincronizar páginas lidas da Biblioteca". Nova suíte `teste-biblioteca.js` (32 no total).

## [1.15.3]
**Capa em vídeo (loop mudo):** as capas de pilar/meta/projeto agora aceitam, além de imagem e GIF, vídeo curto (`.mp4`/`.webm`/`.mov`/`.m4v`). Novo tipo `capa` em `anexarArquivo` (`accept` de imagem + vídeo; vídeo é salvo em `Mídias/Vídeos`, imagem continua em `Mídias/Imagens` — a pasta é decidida pela extensão, não pelo tipo). Helpers `ehVideoCapa` (detecta por extensão) e `criarCapa` (monta `<video autoplay loop muted playsinline>` ou `<img>` conforme o formato) substituem todos os pontos de exibição: banner dos pilares na aba Hoje, detalhe do pilar/meta/projeto e o `colarCapa` dos cards. O vídeo toca sozinho em loop, mudo e sem controles; `pointer-events: none` no CSS mantém o card/botão clicável por cima do vídeo. Botões de capa passaram a dizer "📷 Anexar/trocar capa (imagem/GIF/vídeo)". Suíte `teste-capa-pilar.js` ampliada (imagem e vídeo em runtime); total de 31 suítes verdes.

## [1.15.2]
**Capas sem corte (adaptativas):** `.rh-banner-pilar-capa` usava altura fixa de 72px com `object-fit: cover`, cortando qualquer imagem fora dessa proporção. Agora usa `height: auto` + `object-fit: contain` com `max-height: 160px` e fundo escuro — a imagem/GIF inteiro aparece, sem corte nem distorção, e a altura acompanha a proporção da imagem até o teto. Mesmo tratamento em `.rh-card-capa` (metas/projetos, teto 160px) e `.rh-detalhe-capa` (tetos 320px, era cover com 250px).

## [1.15.1]
**Botões de capa visíveis (correção da 1.15.0):** na 1.15.0 os botões de capa foram colocados no `PilarModal` de fundo, mas o `FormModal` abria por cima e cobria tudo — nem criar nem editar mostravam os botões. O `PilarModal` foi reescrito como modal único (mesmo padrão das avaliações): título, prévia da capa, seção "Capa do pilar (imagem ou GIF animado)" com anexar/remover, campos nome/descrição/ícone/cor gravando direto no objeto e Salvar/Cancelar. Ao criar, um pilar provisório existe durante o formulário para a capa poder ser anexada de imediato; cancelar sem salvar (e sem capa) remove o provisório, sem deixar pilar órfão. Anexar recarrega o modal com a nova prévia.

## [1.15.0]
**Capa por pilar (imagem ou GIF animado):** `PilarModal` passou a ser um modal completo (como os detalhes de meta/projeto): mostra a capa atual quando existe, botões "📷 Anexar/trocar capa (imagem/GIF)" e "⊘ Remover capa", e mantém os campos nome/descrição/ícone/cor. Anexos usam `anexarArquivo('foto', pilar, 'capa')` — o `accept` agora inclui explicitamente `.gif,.webp,.avif,.svg` além de `image/*`, e GIFs animados tocam normalmente no `<img>`. A capa é exibida fixa no topo do card do pilar no banner da aba Hoje (`.rh-banner-pilar-capa`, 72px, `object-fit: cover`) e no detalhe do pilar via `colarCapa`. Pilares novos nascem com `capa: ''` e recebem a capa ao editar (mesmo fluxo de metas/projetos); a migração não precisa de mudança porque `capa` é lida com guarda.

## [1.14.11]
**Vínculo hábito↔meta não salvava no celular:** o `FormModal` só registrava o valor de um campo em `onChange`; quando o controle não dispara esse evento de forma confiável, o Salvar voltava ao valor inicial — a meta nascia como `manual`/sem hábito mesmo com o hábito escolhido no dropdown. Agora cada campo guarda o controle (`_controle`) e o Salvar lê `getValue()` atual antes de montar os valores. O callback de `modalMeta` também sincroniza os vínculos reversos (`tarefa.metaIds`, `projeto.metaIds`) na edição (antes só na criação): troca de hábito/projeto remove o id do vínculo antigo e adiciona no novo. Nova suíte `teste-vinculo-meta.js` (30 no total).

## [1.14.10]
**Auditoria completa com correções:** (1) os 12 usos de `window.confirm` (excluir hábito/meta/projeto/pilar/exercício/registro/avaliação, resgatar item da loja e redefinir dados — pouco confiáveis no webview mobile) foram substituídos pelo `ConfirmModal` (herda de `RhModal`, segue o tema, com Cancelar/Confirmar); o reset agora é um passo só, com backup automático sempre criado antes. (2) `importarJSON` valida a forma do objeto e os campos-array antes de substituir os dados (arquivo inválido é rejeitado sem trocar nada) e roda `migrar()` depois. (3) `migrar()` ganhou guardas de tipo para settings/arrays/`registroDiario` (dados antigos ou importados quebrados não derrubam mais o carregamento) e atribui ids a avaliações legadas sem id; a exclusão de avaliação passou a filtrar por referência (`x !== a`), então apagar uma avaliação antiga não apaga as vizinhas sem id. Nova suíte `teste-auditoria.js`; total de 29 suítes verdes.

## [1.14.9]
**Barra da Missão Secreta zerada até concluir:** o card resumido da aba Hoje usava `msFeita ? 100 : 10`, exibindo 10% de progresso com a missão pendente. Corrigido para `msFeita ? 100 : 0` — missão secreta é binária (concluída ou não), sem progresso parcial.

## [1.14.8]
**Biblioteca de Exercícios vira Crônica:** mesma linguagem visual do Diário (linha do tempo com nós, rolagem interna de 560px). Cada exercício é um item com nome em destaque (dourado), botão × no canto (com `stopPropagation`, excluir segue como antes), chips de grupos musculares, treino vinculado, séries×repetições, peso e ícones de mídia; a observação longa é truncada em 2 linhas na lista (texto completo no `ExercicioModal` e no `title`). Clicar no item abre os detalhes e anexos, como antes.

## [1.14.7]
**Diário de Tarefas: Crônica do Jogador + fim da coluna (PES) Tarefas:** a coluna herdada do Notion (sem uso) saiu da tabela — o campo `tarefa` permanece apenas no detalhe/edição do registro. A tabela virou a Crônica (protótipo B escolhido): linha vertical com nós brilhantes, cada registro um capítulo (data dourada + treino), duração e dificuldade como meta da entrada com chip colorido por dificuldade (Fácil/Moderado/Difícil), rolagem interna de 560px e rodapé CONTAGEM/SOMA. Filtros TODOS/A/B/C e o clique que abre o `RegistroModal` seguem iguais.

## [1.14.6]
**Rank de Treino no balão azul:** `mensagensSistema()` (frases rotativas da faixa do Sistema) passou a incluir o estado do Rank de Treino — título atual com ícone, semanas efetivas e quanto falta para o próximo título. Os avisos de subida/queda continuam no popup do Sistema uma única vez em `verificarSistema`; o balão mostra o estado persistente em qualquer aba.

## [1.14.5]
**Marcos do Rank de Treino baseados em pesquisa:** revisão dos textos de marco de cada título com base em literatura acessada (PubMed/ACSM): a inflexão neural→hipertrofia ocorre por volta de 3–4 semanas (Moritani & deVries 1980; Damas et al. 2016 — área de fibra detectável até a semana 10) — Aprendiz (4) ancorado nela; Lutador (8) celebrado por progresso **mensurável** (não há estudo para "visível a terceiros" num prazo fechado); Guerreiro (16) mantido por ser conservador frente aos protocolos; Mestre (26) coincide com a definição ACSM 2009 de intermediário (~6 meses consistentes); Lenda (39) sem âncora fisiológica (convenção de jogo, texto suavizado para não prometer muscle-up em prazo); Monarca (52) ajustado de "elite/domínio" para "base intermediária sólida" (ACSM reserva "avançado" a anos). Limiares de semanas, bônus de XP e queda gradual (-4/semana) inalterados — a punição segue regra motivacional do jogo, mais dura que a fisiologia (1 semana isolada não reduz massa; força em geral se mantém até ~4 semanas de pausa — Mujika & Padilla 2001; Coleman et al. 2024; perda mensurável aparece em pausas de ~10 semanas — Halonen et al. 2024).

## [1.14.4]
**Painel dos Pilares só na aba Hoje:** `refresh()` só chama `renderBanner()` quando a aba é Hoje (nas demais, o banner é esvaziado) — cada aba mostra só o conteúdo dela. O detalhe de um pilar continua acessível a partir do Hoje. **Rank de Treino no topo:** o card foi movido para o primeiro lugar da aba Treinos (antes do Portão/HUD), visível ao abrir a aba; a escala segue expansível ao clicar.

## [1.14.3]
**Rank de Treino sem letras:** os degraus de treino não usam mais E/D/C/B/A/S — essas letras já pertencem ao rank global do XP (`rankDeNivel`) e geravam confusão. Ficaram só os títulos com ícone próprio (🌱 Iniciante, 🥋 Aprendiz, 🥊 Lutador, ⚔️ Guerreiro, 🎯 Mestre, 🏆 Lenda, 👑 Monarca) no selo do card, na tabela expansível e nos avisos de subida/queda. O estado guardado (`gamificacao.treinoRank`) passou a ser o nome do título; valores antigos em letra são migrados na leitura em `verificarSistema`. Critério, bônus de XP e queda gradual inalterados.

## [1.14.2]
**Via de mão dupla no Rank de Treino:** cada degrau carrega um bônus de XP derivado do rank atual (D +50, C +150, B +350, A +700, S +1200, 👑 +2000), somado em `xpTotal` via `xpRankTreino` — como nível e moedas (`floor(XP/10)`) derivam do XP total, subir de rank sobe tudo junto e cair de rank derruba tudo junto, sem ledger novo. A punição de vacilo ficou **gradual** (substitui a estaca zero da 1.14.1): as semanas efetivas são recalculadas do histórico — semana consistente soma 1, semana encerrada sem bater a meta desconta 4 — então o rank desce degrau por degrau conforme o vacilo (ex.: Monarca com 1–2 semanas vaciladas cai pra S, não pro E). A semana em curso não desconta enquanto não fecha. Os avisos de subida/queda mostram o ganho/perda de XP do bônus.

## [1.14.1]
**Rank de Treino radical (correção de critério):** a pedido do Oodeus, o rank passou do acumulado para a **sequência**: vale a sequência atual de semanas seguidas batendo a meta semanal de treinos. Uma semana encerrada sem bater a meta quebra a sequência, o rank cai conforme a sequência atual (até a estaca zero) e o Sistema anuncia a queda uma vez. A semana em curso ainda não quebra (conta a partir da última encerrada). O total de semanas consistentes no histórico segue exibido no card apenas como informação.

## [1.14.0]
**Rank de Treino (calistenia):** novo card no topo da aba Treinos com selo do rank atual, barra de progresso até o próximo rank e sequência de semanas. A escala fica escondida e expande ao clicar no card (E Iniciante 0–3, D Aprendiz 4, C Lutador 8, B Guerreiro 16, A Mestre 26, S Lenda 39, 👑 Monarca 52 semanas consistentes), com o marco típico de cada degrau e a linha do Rank B destacada como objetivo. O cálculo (`rankTreino`) conta as semanas seg–dom que atingem a meta semanal de treinos já existente nos registros — critério acumulado: semana inconsistente não apaga o progresso, só não avança. Ao subir de degrau, `verificarSistema` anuncia no modal do Sistema (uma vez por rank; a primeira vez só registra o atual).

## [1.13.4]
**Marcações do TaskForge com o Obsidian fechado:** a comparação "o que virou [x] desde a última escrita" dependia de uma base só em memória (`_tfUltimoConteudo`); na primeira sincronização após abrir o Obsidian a base não existia, a importação era pulada e o arquivo era reescrito sem as marcações — marcações feitas no TaskForge com o Obsidian fechado se perdiam. Agora a base de conclusões (`settings.taskForgeBase`) é persistida no `data.json` a cada escrita e usada na abertura; sem base persistida (upgrade), todo [x] do arquivo ainda não registrado no plugin é importado. O anti-eco segue: conclusão já presente na base não reimporta, e o reset continua pulando a importação uma vez. Com o Obsidian aberto, o watcher do vault segue sincronizando ~1s após a mudança no arquivo.

## [1.13.3]
**Observação dos plugins em conjunto:** a aba Ajustes ganha, no final, o card "Plugins que trabalham em conjunto com o RANK UP" — Full Calendar (Quest de Tarefas via API, XP por conclusão), TaskNotes (onde as tarefas são criadas, inclusive recorrentes), TaskForge (ponte da Quest Diária via arquivo, só hábitos) e BRAT (só instalação/atualização pelo GitHub). O texto deixa claro que nenhum deles é obrigatório: sem eles, o plugin funciona sozinho e perde apenas a Quest de Tarefas e a ponte. Mesma seção adicionada ao README do GitHub, com remissão na Instalação.

## [1.13.2]
**Missão Secreta conclui ao abrir a aba:** o registro de visitas em `refresh()` salvava `gamificacao.visitas` mas nunca chamava `verificarSistema()` — então missões do tipo "Abra a aba Treinos/Metas/Histórico" nunca concluíam, mesmo com a visita registrada e o treino registrado pelo modal (que também só salvava). Agora, ao mudar a visita, o plugin salva e checa o Sistema na sequência (a conclusão credita +25 🪙 uma única vez e abre o aviso); o callback de "Registrar treino" também chama `verificarSistema()` após salvar. Sem risco de loop: o refresh disparado pelo salvar encontra a visita já marcada e não repete a checagem.

## [1.13.1]
**Movimento mais fluido no celular:** a varredura de luz do item ativo trocou a animação de `left` por `transform: translateX` (composição na GPU, sem repaint); a digitação da faixa do Sistema passou de 22ms para 45ms por caractere; no celular, animações de `box-shadow`/`filter` ficam estáticas, o cursor pisca mais devagar e os cards usam `contain: layout paint style` para limitar repaint.

## [1.13.0]
**Adaptação real à largura da tela:** a versão anterior travava a view com `overflow-x: hidden` e escondia o conteúdo — não era isso. Removido o travamento; a causa do estouro era `min-width: 900px` aplicado ao próprio container `.rh-tabela-diario/.rh-tabela-ex/.rh-tabela-av`, o mesmo que deveria rolar. A largura mínima agora fica só nas linhas (`.rh-linha-tabela`), o container tem `max-width: 100%` e `overflow-x: auto`, e todos os filhos da view usam `box-sizing: border-box` com `min-width: 0`. Rótulos com `white-space: nowrap` passam a quebrar linha no celular.

## [1.12.9]
**Celular sem rolagem lateral na página:** contenção horizontal em todas as abas (`overflow-x: hidden` na view), cards com `min-width: 0` e 100% de largura, textos longos com quebra de linha (títulos dos portões e chefões), tabelas rolando internamente com toque suave e menu reorganizado como um painel único em grade de 2 colunas. Mapa da semana vira 4 colunas no celular.

## [1.12.8]
**Aba Treinos com a cara do Sistema:** a view marca a aba com `rh-aba-treinos` e o CSS reaplica a paleta do tema em cards, tabelas, filtros, grupos musculares, exercícios, selos e Portão de Treino. Tabelas longas (Diário com 39 registros, Exercícios com observações extensas) ganham brilho da borda, cabeçalho fixo, hover luminoso e rolagem interna com altura máxima de 560px. Animações respeitam `prefers-reduced-motion`.

## [1.12.7]
**Formulários com o mesmo tema:** os modais são renderizados fora da view, por isso não herdavam o `rh-tema-*` e ficavam no azul antigo. `RhModal` agora lê o tema atual e marca `contentEl`/`containerEl` com `rh-modal` + `rh-tema-*`; as variáveis de tema passam a valer também nos modais (`:is(.rh-view, .rh-modal).rh-tema-*`) e fundo, títulos, campos, botões, checkboxes e menus seguem `--rh-accent`, `--rh-borda`, `--interactive-accent`.

## [1.12.6]
**Nome no cabeçalho:** o texto exibido "RASTREADOR DE HÁBITOS" virou "RANK UP". O id interno (`rastreador-odeus`), os comandos e os caminhos de pastas/arquivos seguem intactos para não quebrar integrações.

## [1.12.5]
**Layout reorganizado:** o grid da view usa áreas nomeadas — menu lateral ocupa a coluna esquerda em todas as linhas (começa no topo e fica sticky), enquanto cabeçalho, banner dos Pilares, fala do Sistema e conteúdo ficam na coluna direita. Cards resumidos: 3 por linha (2 no tablet, 1 no celular), mais altos, sem os colchetes `[ ]` do tema e sem o selo "ABRIR" sobreposto ao título; o clique é sinalizado pelo brilho no hover.

## [1.12.4]
**Cards resumidos no Hoje:** a visão padrão mostra quatro cards compactos (⚡ Quest Diária, 📋 Quest de Tarefas, 👹 Chefão Semanal, 🏅 Missão Secreta), cada um com título, duas linhas de informação e barra de progresso. O conteúdo completo fica por trás do clique, com "‹ Voltar ao Hoje"; clicar em Quest Diária abre também a lista de itens.

## [1.12.3]
**Cards viram acessos clicáveis:** Quest Diária, Quest de Tarefas, Chefão Semanal, Missão Secreta e Itens da Quest abrem o conteúdo correspondente em uma tela própria, com botão "‹ Voltar ao Hoje". Cliques nos botões dentro dos cards (marcar hábito, atualizar calendário, abrir baú) não disparam a abertura. Numeração dos cards removida — a intenção era navegação, não decoração.

## [1.12.2]
**Protótipo aplicado por completo:** cards da aba Hoje numerados (01, 02, 03, 04) via contador CSS, e barras de progresso animando o preenchimento ao abrir (`scaleX` da esquerda). Numeração restrita à aba Hoje; animações também respeitam `prefers-reduced-motion`.

## [1.12.1]
**O Sistema alterna frases:** a faixa agora digita uma mensagem, espera 3 segundos e passa para a próxima, em ciclo — como no protótipo. As frases vêm dos dados reais (Quest Diária, Chefão, rank/XP, tarefas do calendário concluídas hoje). Um refresh não reinicia o ciclo; só uma mudança nos dados troca a sequência.

## [1.12.0]
**O Sistema ganhou vida:** as abas viraram um menu lateral estilo RPG, com ícones por seção, brilho pulsando, varredura de luz e ícones flutuando no item ativo. Uma faixa "Sistema falando" escreve frases baseadas nos seus dados reais (Quest Diária, rank/nível, HP do Chefão), com efeito de digitação. Cards e painéis com animações suaves; no celular o menu vira barra horizontal; animações respeitam `prefers-reduced-motion`. Temas continuam valendo (a cor vem de `--rh-accent`).

## [1.11.2]
**Contabilização no game:** conclusões de tarefas do calendário somam XP no `xpTotal` (nível, rank, Chefão e moedas), uma vez por conclusão.

## [1.11.1]
**Data de início nas recorrentes:** o plugin prioriza o `DTSTART` da RRULE quando disponível, em vez do `scheduled` futuro.

## [1.11.0]
**Fim das tarefas que não apareciam:** janela de busca centralizada na data navegada (1 ano atrás / 2 anos à frente) e sincronização automática ao trocar de data.

## [1.10.1]
**Expansão RRULE corrigida:** a regra é lida de `rawEvent.event`.

## [1.10.0]
**Tarefas recorrentes em cada data correta:** expansão de RRULE (DAILY/WEEKLY/MONTHLY, BYDAY, INTERVAL).

## [1.9.9]
Avisos da Quest de Tarefas com tema do Sistema.

## [1.8.5]
**Meta semanal de treinos configurável:** o "5 treinos" do Portão deixou de ser fixo — agora você escolhe em Ajustes → Cálculo (padrão 3 = seg/qua/sex; quando evoluir, sobe para 5 ou outro número de 1 a 31). A barra e o texto `X / N treinos` acompanham na hora.

## [1.8.4]
**Avaliação Corporal por ano:** botões de filtro na galeria (anos mais recentes primeiro + "Todos"), cada um com contador de avaliações; padrão = ano mais recente. Restauradas as 25 avaliações que o bug antigo de exclusão tinha apagado (total: 31 avaliações em 2026/2025/2024).

## [1.8.3]
**Exercícios clicáveis no registro:** ao abrir um registro do Diário de Treinos, os exercícios da ficha agora são links (botões `rh-exercicio-linha`) que abrem o detalhe do exercício — com observação, fotos e vídeos — e mostram 📷/🎬 quando há mídia. Antes eram texto simples.

## [1.8.2]
**Duas correções:** (1) excluir uma avaliação corporal apagava **todas** as avaliações com a mesma data — agora compara só pelo `id`, então apaga apenas a que você clicou e mantém as anteriores; (2) **botão de excluir exercício** adicionado na Biblioteca (coluna Ações) e no modal de detalhe — remove da biblioteca e das fichas A/B/C.

## [1.8.1]
**Correção da aba Treinos:** erro de runtime (`const网格` sem espaço) fazia a página parar depois do HUD — mapa, chefão, selos, fichas, diário, biblioteca e avaliação não apareciam. Corrigido e coberto por teste que executa a renderização completa.

## [1.8.0]
**Aba Treinos gamificada:** Portão de Treino com botão de **registro rápido** (um clique registra o treino de hoje **e marca Calistenia automaticamente** — sem precisar marcar depois); HUD com sequência 🔥, XP da semana, treinos no mês e barra do portão; **mapa de calor da semana**; **Chefão Semanal de Treino** (100 de dano por treino, +50 🪙 ao derrotar); **Selos de Treino** (Iniciado, Sequência 3, Semana Perfeita, Mestre) e **rank nas fichas A/B/C**. Diário, grupos, biblioteca e avaliação mantidos.

## [1.7.1]
**Curva dos Pilares no Histórico:** card novo com um gráfico de 3 linhas (Corpo / Mente / Espírito) dos últimos 12 meses, calculado com a mesma cadeia de sempre aplicada mês a mês. Linhas de referência em 100% (alvo), 70% (equilíbrio) e 40% (atenção), legenda com o valor atual de cada pilar.

## [1.7.0]
**Plugin zerado no GitHub:** o código agora instala **sem hábitos, metas, projetos, pilares, registros ou itens de loja** — quem instala monta o próprio ecossistema do zero. Os dados do Oodeus ficam só no `data.json` local e nos backups (o repositório é o plugin, não backup). Seed antigo removido do código.

## [1.6.8]
**Meta atemporal (sem "mês congelado"):** a meta é criada uma única vez e serve para todos os meses — o progresso que vale é sempre o do mês corrente, lido dos registros do hábito. Removida a opção "mês gravado"; pilar, detalhe da meta e status agora são um termômetro do agora (cai quando você para, sobe quando volta, sem precisar criar metas novas).

## [1.6.7]
**Ícone do caçador:** o botão da barra lateral trocou `list-checks` por `swords` (espadas cruzadas), mais alinhado com a cara Solo Leveling do plugin.

## [1.6.6]
**RANK UP:** renomeado para "RANK UP" (nome exibido, ribbon, comando e aba); o `id` interno `rastreador-odeus` foi mantido para não quebrar a pasta/config do Obsidian. Publicação no GitHub.

## [1.6.5]
**Checkbox desmarcável:** corrigido o "travamento" do ✓ dos hábitos — o `salvar()` reimportava a marcação antiga do arquivo do TaskForge e remarcava o hábito. Agora só são importadas as marcações que mudaram de verdade no app desde a última escrita do plugin (linha de base `_tfUltimoConteudo`).

## [1.6.4]
**Só a Quest Diária no TaskForge:** metas, projetos e treino foram removidos do arquivo (o app mostrava títulos esquisitos); o marcador de conclusão virou uma tag `#rh-hab-ID-DATA` porque o TaskForge exibia o comentário HTML `<!-- ... -->` como texto no título. Ida e volta dos hábitos mantida.

## [1.6.3]
**Caminho correto do TaskForge confirmado pelo print:** o arquivo passou a ser gravado em `TaskNotes/Tasks/TaskForge - Tarefas.md` — exatamente a pasta "Local do Cofre" configurada no app (`/storage/emulated/0/Obsidian/Oodeus/TaskNotes/Tasks/`). Na raiz do cofre as tarefas não apareciam no celular.

## [1.6.2]
**Arquivo na raiz do cofre:** o `TaskForge - Tarefas.md` passou a ser gravado na raiz (mesma pasta que o TaskForge abre), sem cópia em subdiretório; corrigido o reset e documentado o diagnóstico de sincronização.

## [1.6.1]
**Correção do reset:** redefinir os dados não reaporta mais as marcações antigas do arquivo do TaskForge (o reset agora vale de verdade); documentação de teste do TaskForge.

## [1.6.0]
**TaskForge + capas + avisos temáticos:** ponte com o app TaskForge (`TaskNotes/Tasks/TaskForge - Tarefas.md` — a mesma pasta que o app abre) em formato Obsidian Tasks: agenda de 7 dias, treino, metas e projetos, com ⏰ horário configurável; marcar um hábito no app registra a conclusão no plugin — ida e volta. **Capas nos cards de metas e projetos** (botão 📷 na aba e no detalhe). **Notificações do plugin** com a paleta azul do Sistema (só os avisos deste plugin).

## [1.5.1]
**Tema dos modais:** todos os 16 modais do plugin (formulários, detalhes, Loja, Sistema, Ajustes etc.) agora usam a paleta azul do Sistema em vez das cores do tema do Obsidian — classe base `RhModal` no main.js + variáveis do tema reaplicadas no `styles.css`.

## [1.5.0]
**Economia e mundo vivo:** Loja do Sistema com moedas 🪙 (derivadas do XP — o XP nunca é gasto), Baú da Quest Diária, Chefão Semanal com barra de vida (dano = XP da semana; falhar = volta mais forte ×1.25), Missão Secreta diária (+25 🪙), Trilha de Ranks no Status, Relatório semanal de domingo, Aura do Rank no banner, nome/avatar do Jogador, nível por pilar (NV X) e efeitos sonoros sintetizados.

## [1.4.0]
**Missões Principais** (projetos com rank E→S e recompensa em XP + notificação e títulos 🗡️/🐉), **curva de nível** no Status do Jogador, **rank do mês** no Histórico e **Portão de Treino** na aba Treinos (pendente pulsando / aberto com sequência e últimos 7 dias).

## [1.3.0]
**Aparência Solo Leveling:** tema escuro próprio independente do tema do Obsidian, parede de fundo com matriz de pontos (e imagem de fundo personalizável em Ajustes), cards como painéis do Sistema com colchetes e cantos decorados, animações (barra de XP, botões, selo da quest), overlay de LEVEL UP em tela cheia e brilho de portal na meta conquistada.

## [1.2.0]
**O Sistema (gamificação estilo Solo Leveling):** faixa com Jogador/rank/nível/XP nos Pilares, Quest Diária na aba Hoje, Portões nas Metas, Status do Jogador com atributos e 17 títulos, notificações holográficas (LEVELUP!, RANK UP!, quest completa, títulos) e ajustes de XP.

## [1.1.0]
Aba Treinos completa (diário clicável, grupos com imagem e multisseleção, exercícios com mídia e vínculo A/B/C, avaliação em galeria); gráficos de linha para metas e projetos; histórico mensal; meta final opcional; seletor de mídia `[[`; abas **Histórico** e **Ajustes** reformuladas; formulários de avaliação/exercício com botões de anexar capa, imagens, vídeo e link.

## [1.0.0]
Versão inicial: painel de pilares, hábitos, metas, projetos, calendário integrado ao Full Calendar e backups.
