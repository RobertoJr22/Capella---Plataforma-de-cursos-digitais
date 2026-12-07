/**
 * Aviso na consola do navegador (F12) para quem for convencido a colar código lá.
 * É assim que se roubam contas: alguém pede para "colar isto na consola" e o código
 * envia a sessão para fora. O aviso não impede nada, mas alerta a pessoa.
 * A segurança real está no servidor: todos os pedidos são verificados lá.
 */
export default function showConsoleWarning() {
  if (typeof window === 'undefined' || !window.console) return;

  const title = 'color:#b8894f;font-size:32px;font-weight:800;';
  const text = 'font-size:15px;line-height:1.5;';

  // eslint-disable-next-line no-console
  console.log('%cPare!', title);
  // eslint-disable-next-line no-console
  console.log(
    '%cEsta zona do navegador é para programadores. Se alguém lhe pediu para copiar e colar aqui algum código ' +
      'para "desbloquear" um curso, ganhar acesso ou resolver um problema, é uma tentativa de roubar a sua conta. ' +
      'Não cole nada e feche esta janela.',
    text
  );
}
