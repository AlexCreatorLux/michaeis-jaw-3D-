
export interface FoodItem {
  id: string;
  name: string;
  price: number;
  reward: number;
  color: string;
  shape: 'sphere' | 'box' | 'cylinder' | 'mug';
}

export interface GameState {
  coins: number;
  unlockedFoods: string[];
  selectedFoodId: string;
}

export enum GameView {
  LOADING = 'LOADING',
  MENU = 'MENU',
  PLAYING = 'PLAYING'
}
