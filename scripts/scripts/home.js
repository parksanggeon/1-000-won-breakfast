document.addEventListener("DOMContentLoaded", () => {
  const menuTrigger = document.getElementById("widget-menu-trigger");
  const modal = document.getElementById("menu-modal");
  const closeModalBtn = document.getElementById("modal-close-btn");

  const countDisplay = document.getElementById("breakfast-count");

  // --- 메뉴 모달 제어 ---
  menuTrigger.addEventListener("click", () => {
    modal.style.display = "flex";
    // (TODO: 여기서 Firebase에서 오늘 메뉴 정보를 불러옵니다)
  });

  closeModalBtn.addEventListener("click", () => {
    modal.style.display = "none";
  });

  window.addEventListener("click", (event) => {
    if (event.target == modal) {
      modal.style.display = "none";
    }
  });

  // (TODO: 이전날/다음날 버튼 로직 구현)

  // --- 실시간 잔여 수량 로드 (예시) ---
  // (실제로는 관리자 페이지에서 이 값을 업데이트해야 합니다)
  const breakfastRef = db.collection("inventory").doc("breakfast");

  breakfastRef.onSnapshot(
    (doc) => {
      if (doc.exists) {
        countDisplay.textContent = doc.data().remaining;
      } else {
        countDisplay.textContent = "정보 없음";
      }
    },
    (error) => {
      console.error("수량 로드 실패: ", error);
      countDisplay.textContent = "오류";
    }
  );
});