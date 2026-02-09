// Seleciona todos os elementos do DOM no início do script
const tabela = document.getElementById('tabela');
const busca = document.getElementById('busca');
const modal = document.getElementById('modal');
const btnMute = document.getElementById('btn-mute');

let animationId; // Variável para controlar o loop da animação
let somMutado = false;

// Configuração do contexto de áudio para o efeito sonoro
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

/**
 * Toca um som curto (bip) usando Web Audio API.
 */
function tocarSom() {
  if (somMutado) return;
  // Tenta retomar o contexto de áudio se estiver suspenso (comportamento padrão de navegadores)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.type = 'sine'; // Tipo de onda (senoidal = som suave)
  oscillator.frequency.setValueAtTime(800, audioCtx.currentTime); // Frequência em Hz (agudo)
  gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime); // Volume baixo (3%)
  oscillator.start();
  oscillator.stop(audioCtx.currentTime + 0.05); // Duração curta (0.05 segundos)
}

/**
 * Renderiza uma lista de elementos na tabela periódica.
 * @param {Array<Object>} lista - A lista de elementos a ser renderizada.
 */
function render(lista) {
  tabela.innerHTML = ''; // Limpa a tabela antes de renderizar
  
  if (lista.length === 0) {
    tabela.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: white;">Nenhum elemento encontrado.</div>';
    return;
  }

  const fragment = document.createDocumentFragment(); // Usa um fragmento para melhor performance
  lista.forEach(elemento => {
    const divElemento = document.createElement('div');
    divElemento.className = `elemento ${elemento.classe}`;
    divElemento.style.gridColumn = elemento.coluna;
    divElemento.style.gridRow = elemento.linha;
    divElemento.innerHTML = `<div class="numero">${elemento.numero}</div><div class="simbolo">${elemento.simbolo}</div><div class="nome">${elemento.nome}</div>`;
    
    // Torna o elemento focável via teclado
    divElemento.setAttribute('tabindex', '0');
    divElemento.setAttribute('role', 'button');
    divElemento.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); // Evita rolagem com espaço
        abrirModal(elemento);
      }
    });

    divElemento.addEventListener('click', () => abrirModal(elemento));
    divElemento.addEventListener('mouseenter', tocarSom);
    fragment.appendChild(divElemento);
  });
  tabela.appendChild(fragment); // Adiciona o fragmento ao DOM de uma só vez
}

/**
 * Abre o modal com os detalhes de um elemento.
 * @param {Object} elemento - O objeto do elemento a ser exibido.
 */
function abrirModal(elemento) {
  const modalContent = document.querySelector('.modal-content');
  if (!modalContent) return; // Garante que o container do conteúdo exista

  if (modal) modal.style.display = 'flex';

  // --- Lógica da Animação do Átomo ---
  let containerAnimacao = document.getElementById('container-animacao');
  let canvas = document.getElementById('canvas-atomo');
  
  // Cria o container flex se não existir
  if (!containerAnimacao) {
    containerAnimacao = document.createElement('div');
    containerAnimacao.id = 'container-animacao';
    containerAnimacao.style.display = 'flex';
    containerAnimacao.style.alignItems = 'center';
    containerAnimacao.style.justifyContent = 'center';
    containerAnimacao.style.gap = '20px';
    containerAnimacao.style.marginTop = '20px';
    modalContent.appendChild(containerAnimacao);
  }

  // Cria o canvas dentro do container
  if (!canvas && containerAnimacao) {
    canvas = document.createElement('canvas');
    canvas.id = 'canvas-atomo';
    canvas.width = 250;
    canvas.height = 250;
    canvas.style.background = 'rgba(0,0,0,0.1)';
    canvas.style.borderRadius = '50%';
    canvas.style.maxWidth = '100%'; /* Garante que não vaze em telas muito pequenas */
    canvas.style.height = 'auto';   /* Mantém a proporção */
    containerAnimacao.appendChild(canvas);
  }
  
  // Garante que o canvas esteja visível ao abrir o modal (caso tenha sido ocultado anteriormente)
  if (canvas) canvas.style.display = 'block';

  // Cria/Atualiza a legenda
  let legenda = document.getElementById('legenda-atomo');
  if (!legenda && containerAnimacao) {
    legenda = document.createElement('div');
    legenda.id = 'legenda-atomo';
    legenda.style.textAlign = 'left';
    legenda.style.fontSize = '0.9rem';
    legenda.style.color = 'white';
    containerAnimacao.appendChild(legenda);
  }
  // Garante que a legenda esteja visível ao abrir o modal (caso tenha sido ocultada anteriormente)
  if (legenda) legenda.style.display = 'block';

  // Popula a legenda com as informações completas
  if (legenda) {
    const textoGrupo = (elemento.linha >= 8) ? elemento.grupo : `${elemento.grupo} (Grupo ${elemento.coluna})`;
    legenda.innerHTML = `
      <strong>Nome:</strong> ${elemento.nome}<br>
      <strong>Símbolo:</strong> ${elemento.simbolo}<br>
      <strong>Número Atômico:</strong> ${elemento.numero}<br>
      <strong>Massa Atômica:</strong> ${elemento.massa} u<br>
      <strong>Grupo:</strong> ${textoGrupo}<br>
      <strong>Distribuição Eletrônica:</strong> ${elemento.config}
    `;
  }

  // Cancela animação anterior para não sobrepor
  if (animationId) cancelAnimationFrame(animationId); // Interrompe qualquer loop de animação anterior para evitar conflitos ou sobreposição

  // Inicia a animação com o número atômico do elemento
  if (canvas) desenharAtomo(canvas, elemento.numero);
}

/**
 * Desenha e anima o átomo no canvas.
 * @param {HTMLCanvasElement} canvas - O elemento canvas.
 * @param {number} numeroAtomico - O número de elétrons/prótons.
 */
function desenharAtomo(canvas, numeroAtomico) {
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Distribuição eletrônica
  let eletronsRestantes = numeroAtomico;
  const camadas = [];
  let n = 1;
  while (eletronsRestantes > 0) {
    const capacidade = 2 * n * n;
    const qtd = Math.min(eletronsRestantes, capacidade);
    camadas.push({ qtd, n });
    eletronsRestantes -= qtd;
    n++;
  }

  // Configuração das camadas para efeito 3D
  const configCamadas = camadas.map((camada, i) => {
    return {
      ...camada,
      raio: 30 + (i * 20),
      tiltX: Math.random() * Math.PI * 2, // Inclinação aleatória X
      tiltY: Math.random() * Math.PI * 2, // Inclinação aleatória Y
      velocidade: (0.02 - (i * 0.002)) * (i % 2 === 0 ? 1 : -1)
    };
  });

  let anguloBase = 0;

  function animar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Desenha o Núcleo com efeito 3D (gradiente)
    const gradiente = ctx.createRadialGradient(cx, cy, 2, cx, cy, 10);
    gradiente.addColorStop(0, '#FFD700');
    gradiente.addColorStop(1, '#DAA520');
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = gradiente;
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#FFD700';
    ctx.fill();
    ctx.shadowBlur = 0;

    configCamadas.forEach((camada) => {
      // Desenha a órbita (elipse projetada)
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2; a += 0.1) {
        const xBase = camada.raio * Math.cos(a);
        const yBase = camada.raio * Math.sin(a);
        // Rotação 3D simples
        const yRot = yBase * Math.cos(camada.tiltX);
        const zRot = yBase * Math.sin(camada.tiltX);
        const xFinal = xBase * Math.cos(camada.tiltY) + zRot * Math.sin(camada.tiltY);
        const yFinal = yRot;
        
        if (a === 0) ctx.moveTo(cx + xFinal, cy + yFinal);
        else ctx.lineTo(cx + xFinal, cy + yFinal);
      }
      ctx.strokeStyle = 'rgba(114, 114, 114, 0.3)';
      ctx.stroke();

      // Desenha Elétrons
      for (let j = 0; j < camada.qtd; j++) {
        const theta = (Math.PI * 2 * j / camada.qtd) + anguloBase * camada.velocidade * 50;
        
        const xBase = camada.raio * Math.cos(theta);
        const yBase = camada.raio * Math.sin(theta);
        
        const yRot = yBase * Math.cos(camada.tiltX);
        const zRot = yBase * Math.sin(camada.tiltX);
        
        const xFinal = xBase * Math.cos(camada.tiltY) + zRot * Math.sin(camada.tiltY);
        const zFinal = -xBase * Math.sin(camada.tiltY) + zRot * Math.cos(camada.tiltY);
        const yFinal = yRot;

        // Escala baseada na profundidade (z)
        const escala = 1 + (zFinal / 250);
        const alpha = 0.4 + (escala / 2);

        ctx.beginPath();
        ctx.arc(cx + xFinal, cy + yFinal, 4 * escala, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 255, 255, ${Math.min(1, alpha)})`;
        ctx.fill();
        
        if (zFinal > 0) {
             ctx.shadowBlur = 5;
             ctx.shadowColor = '#00FFFF';
             ctx.fill();
             ctx.shadowBlur = 0;
        }
      }
    });

    anguloBase += 0.02;
    animationId = requestAnimationFrame(animar);
  }

  animar();
}

/**
 * Função principal para inicializar a aplicação.
 */
async function init() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const elementos = await response.json();

    // Event listener para o campo de busca
    busca.addEventListener('input', () => {
      const valorBusca = busca.value.toLowerCase();
      const elementosFiltrados = elementos.filter(e => e.nome.toLowerCase().includes(valorBusca) || e.simbolo.toLowerCase().includes(valorBusca));
      render(elementosFiltrados);
    });

    render(elementos); // Renderização inicial
  } catch (error) {
    console.error("Não foi possível carregar os dados dos elementos:", error);
    tabela.innerHTML = '<p class="erro">Falha ao carregar os elementos. Tente novamente mais tarde.</p>';
  }
}

// Cria o botão de fechar dinamicamente e adiciona o evento
const modalContent = document.querySelector('.modal-content');
const btnFechar = document.createElement('span');
btnFechar.className = 'fechar';
btnFechar.textContent = 'X';
btnFechar.style.color = 'white';
if (modalContent) modalContent.appendChild(btnFechar);

btnFechar.addEventListener('click', () => {
  if (modal) modal.style.display = 'none';
  if (animationId) cancelAnimationFrame(animationId);
  // Opcional: Limpar o canvas ou ocultar elementos internos se necessário
});

// Configura o botão de mutar
if (btnMute) {
  btnMute.addEventListener('click', () => {
    somMutado = !somMutado;
    btnMute.textContent = somMutado ? '🔇 Mudo' : '🔊 Som';
  });
}

// Inicia a aplicação
init();