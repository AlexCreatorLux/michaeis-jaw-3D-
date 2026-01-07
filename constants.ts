
import { FoodItem } from './types';

export const FOODS: FoodItem[] = [
  { id: 'apple', name: 'Apple', price: 0, reward: 15, color: '#ff2222', shape: 'sphere' },
  { id: 'grapes', name: 'Grapes', price: 65, reward: 45, color: '#8822ff', shape: 'sphere' },
  { id: 'stone', name: 'Stone', price: 250, reward: 75, color: '#777777', shape: 'box' },
  { id: 'mug', name: 'White Mug', price: 1500, reward: 150, color: '#ffffff', shape: 'mug' },
];

export const INITIAL_STATE = {
  coins: 0,
  unlockedFoods: ['apple'],
  selectedFoodId: 'apple'
};

export const LOGO_URL = 'image.png'; // Using the local file directly
