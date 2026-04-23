'use client'

import { SplineSceneBasic } from "@/components/ui/spline-demo"
import { Spotlight as SpotlightAceternity } from "@/components/ui/spotlight-aceternity"
import { Spotlight as SpotlightIbelick } from "@/components/ui/spotlight-ibelick"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function DemoSplinePage() {
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-foreground">Spline 3D Components Demo</h1>
          <p className="mt-2 text-muted-foreground">
            Showcase of integrated Spline components for testing 3D functionality
          </p>
        </div>

        {/* SplineSceneBasic Demo */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">SplineSceneBasic Component</h2>
          <p className="text-muted-foreground">
            A complete demo component combining Spline scene with aceternity spotlight effect.
          </p>
          <SplineSceneBasic />
        </section>

        {/* Spotlight Components Demo */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Spotlight Components</h2>

          {/* Aceternity Spotlight */}
          <div className="space-y-2">
            <h3 className="text-lg font-medium">Aceternity Spotlight</h3>
            <p className="text-sm text-muted-foreground">
              Animated SVG-based spotlight effect. Position with className props.
            </p>
            <Card className="relative h-64 overflow-hidden bg-black/[0.96]">
              <SpotlightAceternity
                className="-top-40 left-0 md:left-60 md:-top-20"
                fill="white"
              />
              <div className="flex h-full items-center justify-center">
                <div className="text-center text-white">
                  <h4 className="text-xl font-bold">Aceternity Spotlight Demo</h4>
                  <p className="mt-2 text-neutral-300">Hover to see the animated effect</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Ibelick Spotlight */}
          <div className="space-y-2">
            <h3 className="text-lg font-medium">Ibelick Spotlight</h3>
            <p className="text-sm text-muted-foreground">
              Mouse-following radial gradient spotlight. Appears on hover with spring animation.
            </p>
            <Card className="relative h-64 overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800">
              <SpotlightIbelick size={300} />
              <div className="flex h-full items-center justify-center">
                <div className="text-center text-white">
                  <h4 className="text-xl font-bold">Ibelick Spotlight Demo</h4>
                  <p className="mt-2 text-neutral-300">Move your mouse over this card</p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Integration Instructions */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Integration Instructions</h2>
          <Card className="p-6">
            <h3 className="text-lg font-medium mb-4">Command deck hero</h3>
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="font-medium text-foreground">1. Dashboard hero is CSS-only</h4>
                <p className="text-muted-foreground mt-1">
                  <code>CommandCoreHeroV2</code> on the mission overview uses gradients, SVG, and CSS transforms only
                  (no WebGL / Spline) for predictable performance on clinical workstations.
                </p>
                <pre className="mt-2 rounded bg-muted p-3 text-xs overflow-x-auto">
{`<CommandCoreHeroV2
  eyebrow="…"
  title="…"
  lead="…"
  agentModules={orbitModules}
/>`}
                </pre>
              </div>

              <div>
                <h4 className="font-medium text-foreground">2. Optional Spline on this demo page only</h4>
                <p className="text-muted-foreground mt-1">
                  Use <code>SplineScene</code> from <code>@/components/command-deck/spline-scene</code> or{" "}
                  <code>@/components/ui/spline</code> in dedicated demos — not in the main dashboard hero.
                </p>
              </div>

              <div>
                <h4 className="font-medium text-foreground">3. Spotlight Integration</h4>
                <p className="text-muted-foreground mt-1">
                  Add spotlight effects to enhance the visual appeal. Use SpotlightAceternity for
                  animated SVG effects or SpotlightIbelick for mouse-following gradients.
                </p>
                <pre className="mt-2 rounded bg-muted p-3 text-xs overflow-x-auto">
{`<div className="relative">
  <SpotlightAceternity className="-top-40 left-60" fill="white" />
  <SplineScene scene={sceneUrl} className="absolute inset-0" />
  {/* Your content */}
</div>`}
                </pre>
              </div>

              <div>
                <h4 className="font-medium text-foreground">4. Performance Considerations</h4>
                <ul className="text-muted-foreground mt-1 list-disc list-inside space-y-1">
                  <li>Spline scenes are lazy-loaded to improve initial page load</li>
                  <li>Use <code>deferUntilVisible</code> prop for below-the-fold scenes</li>
                  <li>Consider fallback content while scenes load</li>
                  <li>Test on various devices for WebGL compatibility</li>
                </ul>
              </div>
            </div>
          </Card>
        </section>

        {/* Interactive Testing Section */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Interactive Testing</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-6">
              <h3 className="text-lg font-medium mb-4">Spline Scene Variants</h3>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open('https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode', '_blank')}
                >
                  View Demo Scene in Spline
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    const scene = document.querySelector('[data-spline-scene]') as HTMLElement;
                    if (scene) scene.style.opacity = scene.style.opacity === '0.5' ? '1' : '0.5';
                  }}
                >
                  Toggle Scene Visibility
                </Button>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-medium mb-4">Performance Testing</h3>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    if ('performance' in window) {
                      console.log('Navigation Timing:', performance.getEntriesByType('navigation')[0]);
                      console.log('Resource Timing:', performance.getEntriesByType('resource').filter(r => r.name.includes('spline')));
                    }
                  }}
                >
                  Log Performance Metrics
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    const canvases = document.querySelectorAll('canvas');
                    console.log('WebGL Canvases:', canvases.length);
                    canvases.forEach((canvas, i) => {
                      const gl = canvas.getContext('webgl') as WebGLRenderingContext | null ||
                                canvas.getContext('experimental-webgl') as WebGLRenderingContext | null;
                      if (gl) {
                        console.log(`Canvas ${i} WebGL:`, gl.getParameter(gl.VERSION));
                      }
                    });
                  }}
                >
                  Check WebGL Context
                </Button>
              </div>
            </Card>
          </div>
        </section>
      </div>
    </div>
  )
}