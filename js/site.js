// Lógica da página: simulador, lista de doenças, mensagens do WhatsApp e movimentos na rolagem.
// WhatsApp e telefone ficam em "props", logo abaixo.
class Pagina {
  props = { whatsapp: '5561991425414', telefone: '(61) 99142-5414' };
  setState(novo) { Object.assign(this.state, novo); this.pinta(); }

  state = { valor: 8000, meses: 60, doenca: 0, nome: '' };

  brl(n, c) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c ? 2 : 0, maximumFractionDigits: c ? 2 : 0 }).format(Math.max(0, n));
  }

  // IR retido em um mês (ano, mês 1-12), com a tabela vigente naquele mês.
  // Aplica o desconto simplificado (desde mai/2023) e a redução da Lei 15.270/2025 (desde jan/2026).
  irDoMes(valor, ano, mes) {
    const p = ano * 100 + mes;
    const T = p < 202305 ? [1903.98, 142.80, 354.80, 636.13, 869.36, 0]
      : p < 202402 ? [2112.00, 158.40, 370.40, 651.73, 884.96, 528.00]
      : p < 202505 ? [2259.20, 169.44, 381.44, 662.77, 896.00, 564.80]
      : [2428.80, 182.16, 394.16, 675.49, 908.73, 607.20];
    const trib = Math.max(0, valor);
    const b = Math.max(0, trib - T[5]);
    let ir = b <= T[0] ? 0 : b <= 2826.65 ? b * 0.075 - T[1] : b <= 3751.05 ? b * 0.15 - T[2] : b <= 4664.68 ? b * 0.225 - T[3] : b * 0.275 - T[4];
    if (p >= 202601) {
      if (trib <= 5000) ir = 0;
      else if (trib <= 7350) ir -= 978.62 - 0.133145 * trib;
    }
    return Math.max(0, ir);
  }

  // Lista os 60 meses anteriores ao atual, do mais recente ao mais antigo.
  meses60(valor) {
    const h = new Date(), out = [];
    for (let k = 1; k <= 60; k++) {
      const d = new Date(h.getFullYear(), h.getMonth() - k, 1);
      const ir = this.irDoMes(valor, d.getFullYear(), d.getMonth() + 1);
      out.push({ k, d, v: d.getMonth() === 11 ? ir * 2 : ir }); // dezembro inclui o 13º
    }
    return out;
  }

  mesAno(d) { return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); }
  mesCurto(d) { return ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][d.getMonth()] + '/' + String(d.getFullYear()).slice(2); }

  wa(msg) {
    const n = (this.props.whatsapp || '5561991425414').replace(/\D/g, '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg);
  }

  // As palavras do manifesto acendem de cinza para branco conforme a rolagem.
  componentDidMount() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this._f = () => {
      if (this._q) return;
      this._q = requestAnimationFrame(() => {
        this._q = 0;
        // O marca-texto do título final passa quando ele entra na tela.
        // E a caneta azul circula o título das dúvidas.
        for (const id of ['grifo', 'caneta']) { const g = document.getElementById(id); if (!g) continue; const q = g.getBoundingClientRect(); if (q.top > window.innerHeight) g.classList.add('pre'); else if (q.top < window.innerHeight * 0.78) g.classList.remove('pre'); }
        // No celular, o botão fixo sai de cena quando já há outro botão de WhatsApp na tela.
        const fx = document.querySelector('.fixo');
        if (fx) fx.classList.toggle('some', [...document.querySelectorAll('main .pulsa')].some(e => { const q = e.getBoundingClientRect(); return q.bottom > 40 && q.top < window.innerHeight - 30; }));
        // Colagem da primeira página: cada papel anda num ritmo conforme a rolagem.
        const c = document.getElementById('cena');
        if (c) {
          const b = c.parentElement.getBoundingClientRect(), topo = c.closest('.hero').getBoundingClientRect().top;
          const ini = Math.min(b.top - topo, window.innerHeight * 0.55);
          c.style.setProperty('--s', Math.max(0, Math.min(1, (ini - b.top) / b.height)).toFixed(4));
        }
        const el = document.getElementById('manif'); if (!el) return;
        const r = el.getBoundingClientRect(), vh = window.innerHeight, ws = el.querySelectorAll('span');
        const p = (vh * 0.8 - r.top) / (r.height + vh * 0.25) * (ws.length + 3);
        ws.forEach((w, i) => { const t = Math.max(0, Math.min(1, (p - i) / 3)); const c = Math.round(118 + t * 126); w.style.color = 'rgb(' + c + ',' + c + ',' + c + ')'; });
      });
    };
    document.addEventListener('scroll', this._f, { passive: true, capture: true });
    window.addEventListener('resize', this._f);
    this._f(); this._t = setTimeout(this._f, 600);
  }
  componentWillUnmount() { clearTimeout(this._t); document.removeEventListener('scroll', this._f, { capture: true }); window.removeEventListener('resize', this._f); }

  renderVals() {
    const s = this.state, valor = Number(s.valor) || 0, n = Math.min(60, Math.max(1, Number(s.meses) || 1));
    const lista = this.meses60(valor);
    const total = lista.slice(0, n).reduce((a, m) => a + m.v, 0);
    const h = new Date();
    const irHoje = this.irDoMes(valor, h.getFullYear(), h.getMonth() + 1);
    const anos = Math.floor(n / 12), r = n % 12;
    const tempoTxt = [anos ? anos + (anos > 1 ? ' anos' : ' ano') : '', r ? r + (r > 1 ? ' meses' : ' mês') : ''].filter(Boolean).join(' e ');
    const resumo = total < 1 ? 'Com esse valor, a tabela não indica desconto. Se o seu contracheque mostra imposto, vale conferir.'
      : 'É o imposto estimado dos últimos ' + tempoTxt + ', dentro do prazo de 5 anos para pedir.';
    const ganhoV = irHoje < 1 ? 'R$ 0' : '+ ' + this.brl(irHoje);
    const ganhoT = irHoje < 1 ? 'Nessa faixa, a tabela de hoje já não desconta imposto.' : 'a mais por mês no seu benefício, que hoje fica com o imposto.';
    const nomes = [['Câncer','Câncer está na lista da lei.','O nome técnico é neoplasia maligna. Vale também para quem já terminou o tratamento.'],
      ['Cardiopatia grave','Cardiopatia grave está na lista da lei.','O laudo precisa mostrar a gravidade. Exames, cirurgias e internações ajudam a provar.'],
      ['Parkinson','Doença de Parkinson está na lista da lei.','Separe o laudo com a data do diagnóstico: ela define desde quando o imposto pode ser pedido.'],
      ['Cegueira','Cegueira está na lista da lei.','Os tribunais também reconhecem a cegueira de um olho só.'],
      ['Doença renal grave','Nefropatia grave está na lista da lei.','É o nome técnico da doença grave dos rins. Quem faz diálise deve separar os relatórios da clínica.'],
      ['Doença hepática grave','Hepatopatia grave está na lista da lei.','É o nome técnico da doença grave do fígado, como certos casos de cirrose.'],
      ['Esclerose múltipla','Esclerose múltipla está na lista da lei.','Separe o laudo do neurologista e os exames de imagem.'],
      ['Alienação mental','Alienação mental está na lista da lei.','Os tribunais incluem casos de Alzheimer que chegam a esse quadro. O laudo precisa descrever isso.'],
      ['Paralisia irreversível','Paralisia irreversível e incapacitante está na lista.','O laudo deve dizer que a limitação é permanente.'],
      ['Espondilite anquilosante','Espondiloartrose anquilosante está na lista da lei.','É o nome usado na lei para essa doença da coluna.'],
      ['HIV / Aids','A lei prevê a Aids.','Há decisões que estendem a isenção a quem vive com HIV sem sintomas. A conversa é sigilosa.'],
      ['Hanseníase','Hanseníase está na lista da lei.','Separe o laudo e o registro do tratamento.'],
      ['Tuberculose ativa','Tuberculose ativa está na lista da lei.','Separe o laudo e a data do diagnóstico.'],
      ['Doença de Paget','Doença de Paget avançada está na lista da lei.','A lei fala em estados avançados da osteíte deformante.'],
      ['Fibrose cística','Fibrose cística está na lista da lei.','Também chamada de mucoviscidose.'],
      ['Contaminação por radiação','Contaminação por radiação está na lista da lei.','Separe laudos e documentos do trabalho ou do acidente.'],
      ['Não achei a minha','A lista da lei é fechada, mas os nomes enganam.','Muitas vezes o laudo usa um termo e a lei usa outro. Envie o nome que está no seu laudo para conferirmos.']];
    const D = nomes[s.doenca], ultimo = s.doenca === nomes.length - 1;
    return {
      palavras: 'A Receita não avisa que você é isento. O desconto sai todo mês, em silêncio. E cada mês que passa leva embora o mais antigo. Quem não pede, perde.'.split(' ').map(w => w + ' '),
      valor: s.valor, meses: n, tempoTxt, totalFmt: this.brl(total), resumo, temValor: total >= 1, ganhoV, ganhoT,
      valorTxt: s.valor === '' ? '' : Number(s.valor).toLocaleString('pt-BR'),
      setValorTxt: e => { const d = e.target.value.replace(/\D/g, '').slice(0, 6); this.setState({ valor: d ? Number(d) : '' }); },
      setValor: e => this.setState({ valor: e.target.value === '' ? '' : Number(e.target.value) }),
      setMeses: e => this.setState({ meses: Number(e.target.value) }),
      doencas: nomes.map((d, i) => ({ n: d[0], on: i === s.doenca ? 'true' : 'false', pick: () => this.setState({ doenca: i }) })),
      ansT: D[1], ansP: D[2],
      nome: s.nome, setNome: e => this.setState({ nome: e.target.value }), noSubmit: e => e.preventDefault(),
      telefone: this.props.telefone || '(61) 99142-5414',
      telLink: 'tel:+' + (this.props.whatsapp || '5561991425414').replace(/\D/g, ''),
      waGeral: this.wa('Olá! Gostaria de saber se tenho direito à isenção do Imposto de Renda por doença grave.'),
      waCalc: this.wa('Olá! Fiz a simulação no site: benefício de ' + this.brl(valor) + ' por mês e ' + tempoTxt + ' desde o diagnóstico' + '. A estimativa do que posso pedir de volta deu ' + this.brl(total) + '. Gostaria de conferir meu caso.'),
      waDoenca: this.wa(ultimo ? 'Olá! Não achei minha doença na lista do site. No meu laudo está escrito: ' : 'Olá! Tenho diagnóstico de ' + D[0] + ' e gostaria de saber se tenho direito à isenção do Imposto de Renda.'),
      waNome: this.wa('Olá!' + (s.nome.trim() ? ' Meu nome é ' + s.nome.trim() + '.' : '') + ' Gostaria de saber se tenho direito à isenção do Imposto de Renda por doença grave.'),
      faqs: [
        { q: 'Ainda trabalho. A isenção vale para o meu salário?', a: 'Não. Ela vale para aposentadoria, pensão e reforma. O salário de quem está na ativa continua tributado, mesmo que a pessoa também seja aposentada.' },
        { q: 'Preciso passar por perícia médica oficial?', a: 'Nem sempre. Embora a lei mencione o laudo de serviço médico oficial, os tribunais já reconhecem que, dependendo do caso, exames, laudos e relatórios médicos particulares são suficientes para comprovar a doença e garantir a isenção — dispensando a perícia oficial. Avaliamos a sua documentação e indicamos o melhor caminho.' },
        { q: 'Já consegui a isenção. Ainda posso receber algo?', a: 'É possível. Se o diagnóstico é anterior à data em que a isenção começou, o imposto desse intervalo pode ser pedido, respeitados os 5 anos.' },
        { q: 'A doença precisa estar ativa ou ser incurável?', a: 'Não. A jurisprudência entende que o direito à isenção permanece mesmo que a doença esteja controlada ou em remissão. O que conta é o diagnóstico comprovado por laudo.' },
        { q: 'O que devo separar?', a: 'Um laudo com o nome da doença e a data do diagnóstico, exames, documento com foto e os informes de rendimentos dos últimos anos. Se faltar algo, comece com o que tiver.' },
      ],
    };
  }
}

// Liga os dados acima ao HTML: data-t = texto, data-h = link, data-v = campo, data-se = mostrar ou esconder.
Pagina.prototype.pinta = function () {
  const v = this.renderVals(), q = s => document.querySelectorAll(s);
  q('[data-t]').forEach(e => { if (e.textContent !== v[e.dataset.t]) e.textContent = v[e.dataset.t]; });
  q('[data-h]').forEach(e => { e.href = v[e.dataset.h]; });
  q('[data-v]').forEach(e => { const x = String(v[e.dataset.v]); if (e.value !== x) e.value = x; });
  q('[data-se]').forEach(e => { e.hidden = !v[e.dataset.se]; });
  q('[data-at]').forEach(e => e.setAttribute('aria-valuetext', v[e.dataset.at]));
  q('[data-doenca]').forEach((e, i) => e.setAttribute('aria-pressed', v.doencas[i].on));
};
if (typeof document !== 'undefined') {
  const p = new Pagina();
  document.querySelectorAll('[data-ao]').forEach(e => e.addEventListener('input', ev => p.renderVals()[e.dataset.ao](ev)));
  document.querySelectorAll('[data-doenca]').forEach((e, i) => e.addEventListener('click', () => p.setState({ doenca: i })));
  document.querySelectorAll('form').forEach(f => f.addEventListener('submit', ev => ev.preventDefault()));
  p.pinta();
  p.componentDidMount();
}
