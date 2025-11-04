document.addEventListener("DOMContentLoaded", () => {
  const resultDiv = document.getElementById("qr-result");
  let processing = false; // 중복 스캔 방지 플래그

  // 오늘 날짜 문자열 생성 (예: 2025-11-03)
  function getTodayDateString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  // QR 스캔 성공 시 호출될 함수
  async function onScanSuccess(decodedText, decodedResult) {
    if (processing) return; // 이미 처리 중이면 무시
    processing = true; // 처리 시작

    // 1. 사용자 로그인 상태 확인
    const user = auth.currentUser;
    if (!user) {
      resultDiv.textContent = "로그인이 필요합니다. 설정 탭에서 로그인해주세요.";
      resultDiv.className = "error";
      processing = false;
      return;
    }

    // 2. 스캔 유효성 검사 (여기서는 QR 내용이 "VALID_MEAL_TICKET"이라고 가정)
    if (decodedText !== "VALID_MEAL_TICKET") {
      resultDiv.textContent = "유효하지 않은 QR 코드입니다.";
      resultDiv.className = "error";
      processing = false;
      return;
    }

    // 3. 중복 스캔 확인 및 포인트 차감 (Firebase Transaction 사용)
    const today = getTodayDateString();
    const userId = user.uid;
    // 오늘 날짜로 사용 기록(scanLog)을 저장할 문서 참조
    const scanLogRef = db.collection("scanLogs").doc(`${userId}_${today}`);
    // 사용자 정보(포인트) 문서 참조
    const userRef = db.collection("users").doc(userId);

    try {
      await db.runTransaction(async (transaction) => {
        const scanLogDoc = await transaction.get(scanLogRef);
        const userDoc = await transaction.get(userRef);

        // 3-1. 중복 스캔 확인
        if (scanLogDoc.exists) {
          throw new Error("이미 처리된 식권입니다. (중복)");
        }

        // 3-2. 사용자 포인트 확인
        if (!userDoc.exists) {
          throw new Error("사용자 정보를 찾을 수 없습니다.");
        }
        const currentPoints = userDoc.data().points;
        if (currentPoints < 1000) {
          throw new Error(`포인트가 부족합니다. (현재: ${currentPoints}P)`);
        }

        // 3-3. 포인트 차감 및 사용 기록
        const newPoints = currentPoints - 1000;
        transaction.update(userRef, { points: newPoints });
        transaction.set(scanLogRef, {
          userId: userId,
          scannedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      });

      // 4. 트랜잭션 성공
      resultDiv.textContent = "맛있는 한 끼 되세요! (1000P 차감)";
      resultDiv.className = "success";
    } catch (error) {
      // 5. 트랜잭션 실패 (중복, 포인트 부족 등)
      resultDiv.textContent = error.message;
      resultDiv.className = "error";
    } finally {
      processing = false; // 처리 완료
    }
  }

  // QR 스캐너 시작
  function startScanner() {
    const html5QrCode = new Html5Qrcode("qr-reader");
    html5QrCode
      .start(
        { facingMode: "environment" }, // 후면 카메라 사용
        {
          fps: 10,
          qrbox: 250, // 스캔 영역 크기
        },
        onScanSuccess, // 성공 시 콜백
        (errorMessage) => {
          // 스캔 실패(계속 시도 중) 시 로그 (보통 무시함)
        }
      )
      .catch((err) => {
        resultDiv.textContent = "카메라를 시작할 수 없습니다. " + err;
        resultDiv.className = "error";
      });
  }

  // 로그인 상태 확인 후 스캐너 시작
  auth.onAuthStateChanged((user) => {
    if (user) {
      startScanner();
    } else {
      resultDiv.textContent = "로그인이 필요합니다.";
      resultDiv.className = "error";
    }
  });
});