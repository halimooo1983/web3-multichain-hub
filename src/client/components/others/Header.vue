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
  display: flex;
  position: relative;
  top: 0;
  left: 0;
  width: 100%;
  color: white;
  z-index: 1000;
  border-bottom: 2px solid var(--cyber-yellow); /* Changed to a named color */
  height: 48px;
  font-weight: bold;
  color: var(--cyber-yellow);
  background-color: rgb(5 15 42);
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  font-family: "Orbitron", sans-serif;
  font-size: 1rem;
  justify-content: space-between;
}

@media (max-width: 300px) {
  .header {
    font-size: 0.5rem;
  }
  .header > div > img {
    width: 30px !important;
    height: 30px !important;
  }
}

</style>
