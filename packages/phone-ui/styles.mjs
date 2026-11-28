export const phoneUiCss = `
.sdr-phone-ui{position:absolute;inset:0;z-index:10;pointer-events:none;color:#eee5cf;font:16px/1.4 system-ui,sans-serif;box-sizing:border-box;--sdr-bottom:max(16px,env(safe-area-inset-bottom));--sdr-top:max(8px,env(safe-area-inset-top))}
.sdr-phone-ui *{box-sizing:border-box}.sdr-phone-ui [hidden]{display:none!important}
.sdr-phone-ui button{font:inherit;color:inherit;min-height:52px;min-width:48px;border:1px solid #a16b45;border-radius:7px;background:linear-gradient(130deg,#3b2b21,#191d1d 65%);padding:10px 12px;pointer-events:auto;touch-action:manipulation;text-align:left;cursor:pointer}
.sdr-phone-ui button:focus-visible,.sdr-phone-ui [tabindex]:focus-visible{outline:3px solid #f5d08b;outline-offset:3px}
.sdr-phone-ui button:disabled{color:#c1b8a4;border-color:#655a49;background:#242723;cursor:default}
.sdr-phone-ui .sdr-top{position:absolute;top:var(--sdr-top);left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 10px;align-items:start}
.sdr-phone-ui .sdr-title{font-size:19px;font-weight:700;line-height:1.25;margin:4px 0 0;text-shadow:0 1px 3px #000;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sdr-phone-ui .sdr-checkpoint{font-size:12px;text-shadow:0 1px 3px #000;margin:2px 0}
.sdr-phone-ui .sdr-top-buttons{display:flex;gap:6px}.sdr-phone-ui .sdr-top-buttons button{font-size:14px;min-width:56px;text-align:center;padding:10px}
.sdr-phone-ui .sdr-feedback{position:absolute;top:calc(var(--sdr-top) + 91px);left:12px;right:12px;max-height:108px;overflow:auto;padding:8px 10px;margin:0;border-radius:6px;background:#131b1cee;box-shadow:0 1px 8px #0009;font-size:14px;overflow-wrap:anywhere}
.sdr-phone-ui .sdr-move{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:var(--sdr-bottom);width:136px;height:152px;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}
.sdr-phone-ui .sdr-stick{position:absolute;left:8px;top:4px;width:120px;height:120px;border:2px solid #ba946fbb;border-radius:50%;background:radial-gradient(circle,#302d2599,#101b1cbf);box-shadow:inset 0 0 14px #0008}
.sdr-phone-ui .sdr-thumb{position:absolute;left:39px;top:39px;width:38px;height:38px;border:2px solid #e1c593;border-radius:50%;background:#63513bd9;pointer-events:none}
.sdr-phone-ui .sdr-move-caption{position:absolute;bottom:0;width:136px;text-align:center;font-size:13px;text-shadow:0 1px 3px #000}
.sdr-phone-ui .sdr-actions{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:var(--sdr-bottom);width:calc(50% - 22px);max-width:210px;max-height:46%;display:flex;flex-direction:column;gap:8px;overflow-y:auto;overscroll-behavior:contain;pointer-events:auto;touch-action:pan-y}
.sdr-phone-ui .sdr-actions button{flex:none;width:100%;font-size:14px;line-height:1.3;overflow-wrap:anywhere}
.sdr-phone-ui .sdr-reason{display:block;font-size:12px;line-height:1.35;margin-top:4px;color:#cbbfa8}
.sdr-phone-ui .sdr-look-hint{position:absolute;right:18px;top:49%;max-width:45%;font-size:12px;color:#eee2c5bb;text-shadow:0 1px 3px #000}
.sdr-phone-ui .sdr-panel{position:absolute;left:12px;right:12px;top:calc(var(--sdr-top) + 76px);bottom:var(--sdr-bottom);padding:16px;border:1px solid #a27750;border-radius:10px;background:linear-gradient(145deg,#38291cf5,#111b1bfc 28%);box-shadow:0 4px 30px #000c;pointer-events:auto;display:flex;flex-direction:column;gap:12px;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
.sdr-phone-ui .sdr-panel h2{font-size:21px;line-height:1.25;margin:0;overflow-wrap:anywhere}
.sdr-phone-ui .sdr-story-text{white-space:pre-wrap;font-size:16px;line-height:1.55;overflow:auto;flex:1;min-height:0;overscroll-behavior:contain;touch-action:pan-y;user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}
.sdr-phone-ui .sdr-menu{bottom:auto;max-height:calc(100% - var(--sdr-top) - var(--sdr-bottom) - 84px)}
.sdr-phone-ui .sdr-menu p{font-size:14px;margin:0}.sdr-phone-ui .sdr-menu button{width:100%}
@media(max-width:370px){.sdr-phone-ui .sdr-title{font-size:18px}.sdr-phone-ui .sdr-top-buttons{gap:4px}.sdr-phone-ui .sdr-top-buttons button{min-width:52px;padding:9px}.sdr-phone-ui .sdr-move{left:12px}.sdr-phone-ui .sdr-actions{right:10px;width:calc(50% - 18px)}}
`;
