// URL base do backend
const API_URL = 'http://localhost:3001/api/descarte';

const descricaoInput = document.getElementById('descricao');
const analisarBtn = document.getElementById('analisarBtn');
const statusMsg = document.getElementById('statusMsg');

const resultadoSection = document.getElementById('resultadoSection');
const resDescricao = document.getElementById('resDescricao');
const resTipo = document.getElementById('resTipo');
const resReciclavel = document.getElementById('resReciclavel');
const resLixeira = document.getElementById('resLixeira');
const resOrientacoes = document.getElementById('resOrientacoes');
const resEducativo = document.getElementById('resEducativo');

function setLoading(loading) {
  if (loading) {
    analisarBtn.disabled = true;
    analisarBtn.textContent = 'Analisando...';
    statusMsg.textContent = 'Consultando a IA, aguarde alguns segundos...';
    statusMsg.classList.remove('error');
  } else {
    analisarBtn.disabled = false;
    analisarBtn.textContent = 'Analisar descarte';
  }
}

function mostrarErro(msg) {
  statusMsg.textContent = msg;
  statusMsg.classList.add('error');
  resultadoSection.classList.add('hidden');
}

function preencherResultado(data) {
  resDescricao.textContent = data.descricaoUsuario || '-';
  resTipo.textContent = data.tipoResiduo || '-';
  resLixeira.textContent = data.lixeiraIndicada || '-';
  resOrientacoes.textContent = data.orientacoes || '-';
  resEducativo.textContent = data.conteudoEducativo || '-';

  const reciclavel = data.reciclavel;
  resReciclavel.textContent = reciclavel
    ? 'Sim, reciclável'
    : 'Não reciclável / resíduo especial';

  resReciclavel.classList.remove('reciclavel-true', 'reciclavel-false');
  if (reciclavel === true) {
    resReciclavel.classList.add('reciclavel-true');
  } else {
    resReciclavel.classList.add('reciclavel-false');
  }

  resultadoSection.classList.remove('hidden');
}

async function analisarDescarte() {
  const descricao = descricaoInput.value.trim();

  if (descricao.length < 3) {
    mostrarErro('Por favor, descreva melhor o resíduo (mínimo 3 caracteres).');
    return;
  }

  setLoading(true);
  statusMsg.textContent = '';

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ descricao }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Erro da API:', data);
      mostrarErro(
        data?.error ||
          'Ocorreu um erro ao processar o descarte. Tente novamente em instantes.',
      );
      return;
    }

    statusMsg.textContent = 'Análise concluída com sucesso! ✅';
    statusMsg.classList.remove('error');
    preencherResultado(data);
  } catch (error) {
    console.error('Erro na requisição:', error);
    mostrarErro(
      'Não foi possível conectar ao servidor. Verifique se o backend está rodando.',
    );
  } finally {
    setLoading(false);
  }
}

analisarBtn.addEventListener('click', analisarDescarte);

// Permite apertar Enter+Ctrl para enviar (opcional)
descricaoInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.ctrlKey) {
    analisarDescarte();
  }
});
