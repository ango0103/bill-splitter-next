export const THEME_KEY = "bill-splitter-next:theme";

/**
 * Runs in <head> before the page paints: use the saved choice, otherwise the
 * system setting, so there's no flash of the wrong theme.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}})()`;
