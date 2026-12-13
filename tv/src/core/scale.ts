// Flutter mede em dp (TV 1080p ~ 960x540dp). Aqui 1px CSS == 1dp: em TVs aplicamos zoom.
export const BASE_WIDTH = 960;
const isTv = /Tizen|Web0S|webOS|SMART-TV|SmartTV/i.test(navigator.userAgent);

export function installScale() {
  const apply = () => {
    const z = isTv ? window.innerWidth / BASE_WIDTH : 1;
    const app = document.getElementById('app')!;
    (app.style as CSSStyleDeclaration & { zoom: string }).zoom = String(z);
    app.style.width = `${window.innerWidth / z}px`;
    app.style.height = `${window.innerHeight / z}px`;
  };
  apply();
  window.addEventListener('resize', apply);
}
