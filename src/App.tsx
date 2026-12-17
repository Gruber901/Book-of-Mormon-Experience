import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

// Phase 0 placeholder: proves the R3F pipeline renders. The real globe arrives in Phase 1.
export function App() {
  return (
    <Canvas camera={{ position: [0, 0, 3] }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 3, 5]} intensity={1.2} />
      <mesh>
        <icosahedronGeometry args={[1, 4]} />
        <meshToonMaterial color="#5b8fb0" />
      </mesh>
      <OrbitControls enablePan={false} minDistance={1.3} maxDistance={6} />
    </Canvas>
  );
}
