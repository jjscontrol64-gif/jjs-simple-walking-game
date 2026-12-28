// Local reference build for diagnosing lighting and post-processing costs.
export function originalRenderer(renderer,scene,camera,uniforms){
  uniforms.sun.value.set(0,0,0,1)
  const light=document.createElement('div')
  light.style.cssText='position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 18% -15%,#ffe5a750,transparent 54%),radial-gradient(ellipse at 50% 44%,transparent 48%,#071d2038 88%,#0b1d2c77 112%)'
  renderer.domElement.after(light)
  return {
    show(){},
    resize(){},
    render(){renderer.render(scene,camera)}
  }
}
