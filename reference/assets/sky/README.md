# Asma ul Husna sky
Open Preview.html in a browser and toggle Night. The demo embeds the assets and uses the Lateef Bold sample from the earlier collection. The Next.js component and stylesheet live in features/environments/sky/.

The production assets live in `public/assets/environments/sky/`. The root layout mounts `EnvironmentLayout` inside `StoreProvider`. The layout selects Sky from the registry and passes the current color mode and animation preference through to the background. System color mode follows the device through CSS and can render before hydration.

Keep Sky mounted when the Name changes. Key the Name by ID. The component is decorative and ignores clicks. Change layer speeds in `Sky.module.css`. It uses CSS animations and respects reduced motion. The standalone demo includes its own theme button. The root-relative URLs assume a deployment at the domain root.
