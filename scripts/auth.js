document.addEventListener("DOMContentLoaded", () => {
  // --- '학번'을 '이메일'로 변환하기 위한 가상 도메인 ---
  // (이 도메인은 실제 존재할 필요가 없습니다. Firebase 인증용 ID로만 사용됩니다.)
  const DUMMY_DOMAIN = "@student.id";

  // --- 폼 요소 선택 ---
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const authSection = document.getElementById("auth-section");
  const userInfoSection = document.getElementById("user-info-section");

  const loginBtn = document.getElementById("login-btn");
  const signupBtn = document.getElementById("signup-btn");
  const logoutBtn = document.getElementById("logout-btn");

  const showSignup = document.getElementById("show-signup");
  const showLogin = document.getElementById("show-login");

  // --- 사용자 정보 표시 요소 선택 ---
  const userNameDisplay = document.getElementById("user-name");
  const userStudentIdDisplay = document.getElementById("user-student-id");
  const userPointsDisplay = document.getElementById("user-points");

  // --- 폼 전환 ---
  showSignup.addEventListener("click", (e) => {
    e.preventDefault();
    loginForm.classList.add("hidden");
    signupForm.classList.remove("hidden");
  });

  showLogin.addEventListener("click", (e) => {
    e.preventDefault();
    signupForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
  });

  // --- 회원가입 ---
  signupBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    // 폼에서 값 가져오기
    const studentId = document.getElementById("signup-student-id").value;
    const name = document.getElementById("signup-name").value;
    const major = document.getElementById("signup-major").value;
    const password = document.getElementById("signup-password").value;

    if (!studentId || !name || !major || !password) {
      alert("모든 항목을 입력해주세요.");
      return;
    }

    // '학번'을 Firebase Auth용 '이메일'로 변환
    const email = studentId + DUMMY_DOMAIN;

    try {
      // 1. Firebase Authentication에 사용자 생성
      const userCredential = await auth.createUserWithEmailAndPassword(
        email,
        password
      );

      // 2. Firestore 'users' 컬렉션에 상세 정보 저장 (학번, 이름, 전공 등)
      await db.collection("users").doc(userCredential.user.uid).set({
        studentId: studentId,
        name: name,
        major: major,
        email: email, // 인증용 이메일 (참조용)
        points: 5000, // 신규가입 포인트 5000점으로 설정
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      alert("회원가입 성공! 로그인되었습니다.");
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        alert("이미 가입된 학번입니다.");
      } else if (error.code === "auth/weak-password") {
        alert("비밀번호는 6자리 이상이어야 합니다.");
      } else {
        alert("회원가입 실패: " + error.message);
      }
    }
  });

  // --- 로그인 ---
  loginBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    const studentId = document.getElementById("login-student-id").value;
    const password = document.getElementById("login-password").value;

    if (!studentId || !password) {
      alert("학번과 비밀번호를 입력해주세요.");
      return;
    }

    // '학번'을 '이메일'로 변환
    const email = studentId + DUMMY_DOMAIN;

    try {
      await auth.signInWithEmailAndPassword(email, password);
      alert("로그인 성공!");
    } catch (error) {
      if (
        error.code === "auth/user-not-found" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/invalid-credential" // 최신 Firebase SDK 오류 코드
      ) {
        alert("학번 또는 비밀번호가 일치하지 않습니다.");
      } else {
        alert("로그인 실패: " + error.message);
      }
    }
  });

  // --- 로그아웃 ---
  logoutBtn.addEventListener("click", () => {
    auth.signOut();
    alert("로그아웃되었습니다.");
  });

  // --- 인증 상태 감지 ---
  auth.onAuthStateChanged((user) => {
    if (user) {
      // 로그인된 상태
      authSection.classList.add("hidden");
      userInfoSection.classList.remove("hidden");

      // Firestore에서 사용자 상세 정보(이름, 학번, 포인트) 가져오기
      const userDocRef = db.collection("users").doc(user.uid);
      userDocRef.onSnapshot(
        (doc) => {
          if (doc.exists) {
            const userData = doc.data();
            userNameDisplay.textContent = userData.name || "사용자";
            userStudentIdDisplay.textContent = userData.studentId || "정보 없음";
            userPointsDisplay.textContent = userData.points || 0;
          } else {
            console.log("사용자 데이터를 찾을 수 없습니다.");
            // Auth에는 등록되었으나 Firestore에 데이터가 없는 비정상 상태
            userNameDisplay.textContent = "정보 없음";
            userStudentIdDisplay.textContent = "정보 없음";
            userPointsDisplay.textContent = 0;
          }
        },
        (error) => {
          console.error("사용자 정보 로드 실패: ", error);
        }
      );
    } else {
      // 로그아웃된 상태
      authSection.classList.remove("hidden");
      userInfoSection.classList.add("hidden");
      userNameDisplay.textContent = "--";
      userStudentIdDisplay.textContent = "--";
      userPointsDisplay.textContent = "--";
    }
  });
});