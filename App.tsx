
import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { GameView, GameState, FoodItem } from './types';
import { FOODS, INITIAL_STATE, LOGO_URL } from './constants';

const App: React.FC = () => {
  const [view, setView] = useState<GameView>(GameView.LOADING);
  const [progress, setProgress] = useState(0);
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('michaels_jaw_progress_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_STATE;
      }
    }
    return INITIAL_STATE;
  });
  
  const [showSettings, setShowSettings] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Persistence logic - explicitly watching gameState changes
  useEffect(() => {
    localStorage.setItem('michaels_jaw_progress_v2', JSON.stringify(gameState));
  }, [gameState]);

  // Loading Simulation
  useEffect(() => {
    if (view === GameView.LOADING) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => setView(GameView.MENU), 500);
            return 100;
          }
          return prev + Math.floor(Math.random() * 8) + 2;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [view]);

  const handleReset = () => {
    setGameState(INITIAL_STATE);
    localStorage.setItem('michaels_jaw_progress_v2', JSON.stringify(INITIAL_STATE));
    setShowResetConfirm(false);
    setShowSettings(false);
  };

  const buyFood = (food: FoodItem) => {
    const isUnlocked = gameState.unlockedFoods.includes(food.id);
    
    if (!isUnlocked && gameState.coins >= food.price) {
      // Purchase new food
      setGameState(prev => {
        const newState = {
          ...prev,
          coins: prev.coins - food.price,
          unlockedFoods: [...prev.unlockedFoods, food.id],
          selectedFoodId: food.id
        };
        return newState;
      });
    } else if (isUnlocked) {
      // Select already owned food
      setGameState(prev => ({ ...prev, selectedFoodId: food.id }));
    }
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      {view === GameView.LOADING && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 text-white z-50">
          <img src={LOGO_URL} alt="Logo" className="w-64 h-auto mb-8 animate-pulse" />
          <div className="text-2xl font-bold mb-2">Loading... {Math.min(progress, 100)}%</div>
          <div className="w-64 h-4 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700">
            <div 
              className="h-full bg-blue-500 transition-all duration-200" 
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>
      )}

      {view === GameView.MENU && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 text-white z-40">
           <img src={LOGO_URL} alt="Logo" className="w-80 h-auto mb-12" />
           <button 
             onClick={() => setView(GameView.PLAYING)}
             className="w-48 py-3 bg-green-600 hover:bg-green-500 text-xl font-bold rounded-lg shadow-lg transform transition active:scale-95 mb-4"
           >
             PLAY
           </button>
           <button 
             onClick={() => setShowSettings(true)}
             className="w-48 py-3 bg-zinc-700 hover:bg-zinc-600 text-xl font-bold rounded-lg shadow-lg transform transition active:scale-95"
           >
             SETTINGS
           </button>
        </div>
      )}

      {view === GameView.PLAYING && (
        <GameWorld 
          gameState={gameState} 
          setGameState={setGameState} 
          onExit={() => setView(GameView.MENU)}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100]">
          <div className="bg-zinc-800 p-8 rounded-xl shadow-2xl relative w-96 text-white border border-zinc-700">
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white text-2xl"
            >
              ✕
            </button>
            <h2 className="text-2xl font-bold mb-6 text-center">Settings</h2>
            <button 
              onClick={() => setShowResetConfirm(true)}
              className="w-full py-3 bg-red-600 hover:bg-red-500 rounded font-bold transition active:scale-95"
            >
              Стереть моё прохождение игры
            </button>
          </div>
        </div>
      )}

      {/* Reset Confirmation */}
      {showResetConfirm && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-[110]">
          <div className="bg-white p-8 rounded shadow-2xl w-[400px] text-zinc-900 text-center">
            <p className="text-lg font-bold mb-6">
              Вы точно хотите стереть всё свое прохождение игры? Это весь ваш игровой прогресс в игре!
            </p>
            <div className="flex gap-4">
              <button 
                onClick={handleReset}
                className="flex-1 py-3 bg-red-600 text-white font-bold rounded hover:bg-red-700"
              >
                ДА
              </button>
              <button 
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-3 bg-zinc-200 text-zinc-900 font-bold rounded hover:bg-zinc-300"
              >
                НЕТ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shop Overlay in Playing View */}
      {view === GameView.PLAYING && (
        <div className="absolute top-4 right-4 z-30 bg-zinc-900/80 p-4 rounded-lg border border-zinc-700 backdrop-blur-sm w-48 text-white">
          <h3 className="text-center font-bold mb-3 border-b border-zinc-700 pb-2">Food Shop</h3>
          <div className="space-y-2">
            {FOODS.map(f => {
              const unlocked = gameState.unlockedFoods.includes(f.id);
              const canAfford = gameState.coins >= f.price;
              const isSelected = gameState.selectedFoodId === f.id;
              
              return (
                <button
                  key={f.id}
                  disabled={!unlocked && !canAfford}
                  onClick={() => buyFood(f)}
                  className={`w-full text-left p-2 rounded transition text-sm ${
                    isSelected ? 'ring-2 ring-yellow-400 bg-zinc-700' : 'bg-zinc-800'
                  } ${!unlocked && !canAfford ? 'opacity-50 cursor-not-allowed' : 'hover:bg-zinc-700'}`}
                >
                  <div className="font-bold flex justify-between">
                    <span>{f.name}</span>
                    <span className="text-yellow-400">{unlocked ? '' : `${f.price}c`}</span>
                  </div>
                  <div className="text-xs text-zinc-400">+{f.reward} coins</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stats UI */}
      {view === GameView.PLAYING && (
        <div className="absolute top-4 left-4 z-30 pointer-events-none">
          <div className="bg-zinc-900/80 p-4 rounded-lg border border-zinc-700 backdrop-blur-sm flex items-center gap-3">
             <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center text-zinc-900 font-bold shadow-inner">C</div>
             <span className="text-2xl font-black text-white">{gameState.coins}</span>
          </div>
          <button 
            onClick={() => setView(GameView.MENU)}
            className="mt-4 pointer-events-auto px-4 py-2 bg-zinc-800 text-white rounded hover:bg-zinc-700 text-sm font-bold border border-zinc-600"
          >
            ← MENU
          </button>
        </div>
      )}
    </div>
  );
};

interface GameWorldProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onExit: () => void;
}

const GameWorld: React.FC<GameWorldProps> = ({ gameState, setGameState }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  
  const jawTopRef = useRef<THREE.Group | null>(null);
  const jawBottomRef = useRef<THREE.Group | null>(null);
  const currentFoodRef = useRef<THREE.Mesh | null>(null);
  const particlesRef = useRef<THREE.Points[]>([]);
  
  const [isEating, setIsEating] = useState(false);
  const [canEat, setCanEat] = useState(true);

  // Initialize Scene
  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 1, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    const floorGeo = new THREE.PlaneGeometry(20, 20);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x444444 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const jawColor = 0xffeebb;
    const jawTop = new THREE.Group();
    const jawBottom = new THREE.Group();

    const teethMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const jawMat = new THREE.MeshStandardMaterial({ color: jawColor });

    const topBase = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 3), jawMat);
    topBase.position.y = 0.5;
    topBase.castShadow = true;
    jawTop.add(topBase);
    
    for (let i = -1.5; i <= 1.5; i += 0.75) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), teethMat);
      tooth.position.set(i, -0.2, 1.2);
      jawTop.add(tooth);
    }

    const botBase = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 3), jawMat);
    botBase.position.y = -0.5;
    botBase.castShadow = true;
    jawBottom.add(botBase);

    for (let i = -1.5; i <= 1.5; i += 0.75) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), teethMat);
      tooth.position.set(i, 0.2, 1.2);
      jawBottom.add(tooth);
    }

    jawTop.position.y = 2.5;
    jawBottom.position.y = 0.5;
    
    scene.add(jawTop);
    scene.add(jawBottom);
    jawTopRef.current = jawTop;
    jawBottomRef.current = jawBottom;

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      
      if (!isEating && jawTopRef.current) {
        jawTopRef.current.position.y = 2.5 + Math.sin(Date.now() * 0.002) * 0.1;
      }

      particlesRef.current.forEach((p, i) => {
        p.position.y -= 0.05;
        p.scale.multiplyScalar(0.95);
        if (p.scale.x < 0.01) {
          scene.remove(p);
          particlesRef.current.splice(i, 1);
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      renderer.dispose();
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    
    if (currentFoodRef.current) {
      sceneRef.current.remove(currentFoodRef.current);
    }

    if (canEat) {
      const food = FOODS.find(f => f.id === gameState.selectedFoodId) || FOODS[0];
      let geometry: THREE.BufferGeometry;
      
      switch(food.shape) {
        case 'box': geometry = new THREE.BoxGeometry(0.8, 0.8, 0.8); break;
        case 'mug': geometry = new THREE.CylinderGeometry(0.4, 0.4, 1, 16); break;
        default: geometry = new THREE.SphereGeometry(0.5, 16, 16); break;
      }

      const material = new THREE.MeshStandardMaterial({ color: food.color });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(3, 1, 2); 
      mesh.castShadow = true;
      sceneRef.current.add(mesh);
      currentFoodRef.current = mesh;
    }
  }, [gameState.selectedFoodId, canEat]);

  const triggerBite = useCallback(async () => {
    if (!canEat || isEating || !jawTopRef.current || !jawBottomRef.current || !currentFoodRef.current) return;

    setIsEating(true);
    setCanEat(false);

    const food = FOODS.find(f => f.id === gameState.selectedFoodId) || FOODS[0];
    const foodMesh = currentFoodRef.current;
    
    const targetX = 0;
    const targetY = 1.5;
    const targetZ = 1;
    
    const startX = foodMesh.position.x;
    const startY = foodMesh.position.y;
    const startZ = foodMesh.position.z;

    let t = 0;
    const moveInterval = setInterval(() => {
      t += 0.05;
      foodMesh.position.x = THREE.MathUtils.lerp(startX, targetX, t);
      foodMesh.position.y = THREE.MathUtils.lerp(startY, targetY, t);
      foodMesh.position.z = THREE.MathUtils.lerp(startZ, targetZ, t);
      
      if (t >= 1) {
        clearInterval(moveInterval);
        
        let biteT = 0;
        const biteInterval = setInterval(() => {
          biteT += 0.2;
          if (jawTopRef.current) {
            jawTopRef.current.position.y = THREE.MathUtils.lerp(2.5, 1.8, biteT);
          }
          
          if (biteT >= 1) {
            clearInterval(biteInterval);
            createParticles(food.color);
            sceneRef.current?.remove(foodMesh);
            
            // Increment coins and preserve purchases
            setGameState(prev => ({ 
              ...prev, 
              coins: prev.coins + food.reward 
            }));
            
            let releaseT = 0;
            const releaseInterval = setInterval(() => {
              releaseT += 0.1;
              if (jawTopRef.current) {
                jawTopRef.current.position.y = THREE.MathUtils.lerp(1.8, 2.5, releaseT);
              }
              if (releaseT >= 1) {
                clearInterval(releaseInterval);
                setIsEating(false);
                setTimeout(() => {
                  setCanEat(true);
                }, 3000);
              }
            }, 20);
          }
        }, 20);
      }
    }, 20);

  }, [canEat, isEating, gameState.selectedFoodId]);

  const createParticles = (color: string) => {
    if (!sceneRef.current) return;
    const count = 20;
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    for (let i = 0; i < count; i++) {
      vertices.push(
        (Math.random() - 0.5) * 2,
        1.5 + Math.random(),
        1 + (Math.random() - 0.5) * 2
      );
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const material = new THREE.PointsMaterial({ color, size: 0.15 });
    const points = new THREE.Points(geometry, material);
    sceneRef.current.add(points);
    particlesRef.current.push(points);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!rendererRef.current || !cameraRef.current || !currentFoodRef.current) return;
    
    const mouse = new THREE.Vector2();
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    
    const intersects = raycaster.intersectObject(currentFoodRef.current);
    if (intersects.length > 0) {
      triggerBite();
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full cursor-pointer" 
      onPointerDown={handlePointerDown}
    />
  );
};

export default App;
