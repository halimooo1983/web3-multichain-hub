<template>
<div class="header" ref="headerRef">
  <div class="logo-section">
    <h1 class="app-title">CryptoTX</h1>
  </div>
  <div class="nav-section">
    <button
      v-if="is_authenticated"
      @click="navigateToTransactions"
      class="nav-button"
      :class="{ active: navigation_state_page === 'transactions' }"
    >
      Transactions
    </button>
    <button
      @click="navigateToGames"
      class="nav-button"
      :class="{ active: navigation_state_page === 'games' }"
    >
      Games
    </button>
    <button
      v-if="is_authenticated"
      @click="navigateToShop"
      class="nav-button"
      :class="{ active: navigation_state_page === 'shop' }"
    >
      Shop
    </button>
  </div>
</div>
</template>

<script setup>
import { useGlobalStore } from '@/client/stores/global';
import { storeToRefs } from 'pinia';

const store = useGlobalStore();
const { navigation_state_page, is_authenticated } = storeToRefs(store);

function navigateToTransactions() {
  navigation_state_page.value = 'transactions';
}

function navigateToGames() {
  navigation_state_page.value = 'games';
}

function navigateToShop() {
  navigation_state_page.value = 'shop';
}
</script>

<style scoped>
.header {
  position: relative;
  top: 0;
  left: 0;
  width: 100%;
  color: white;
  z-index: 1000;
  border-bottom: 2px solid #00ff41;
  height: 60px;
  font-weight: bold;
  color: #00ff41;
  background-color: rgb(5 15 42);
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  font-family: "Courier New", monospace;
  font-size: 1rem;
  justify-content: space-between;
  padding: 0 20px;
}

.logo-section {
  display: flex;
  align-items: center;
}

.app-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: bold;
  text-shadow: 0 0 10px #00ff41;
}

.nav-section {
  display: flex;
  gap: 15px;
  justify-content: flex-end;
}

.nav-button {
  background: none;
  border: 1px solid #333;
  color: #00ff41;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-family: "Courier New", monospace;
  font-size: 0.9rem;
  transition: all 0.3s ease;
  text-transform: uppercase;
}

.nav-button:hover {
  border-color: #00ff41;
  background: rgba(0, 255, 65, 0.1);
  box-shadow: 0 0 10px rgba(0, 255, 65, 0.3);
}

.nav-button.active {
  background: #00ff41;
  color: #000;
  border-color: #00ff41;
}

@media (max-width: 768px) {
  .header {
    font-size: 0.8rem;
    grid-template-columns: 1fr;
    height: auto;
    padding: 10px;
    gap: 10px;
  }

  .logo-section {
    justify-content: center;
  }

  .app-title {
    font-size: 1.2rem;
  }

  .nav-section {
    justify-content: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  .nav-button {
    padding: 6px 12px;
    font-size: 0.8rem;
  }
}

@media (max-width: 480px) {
  .header {
    font-size: 0.7rem;
  }

  .app-title {
    font-size: 1rem;
  }

  .nav-button {
    padding: 4px 8px;
    font-size: 0.7rem;
  }
}
</style>
