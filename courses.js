import {
    getAuth,
    onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import {
    getFirestore,
    collection,
    getDocs,
    onSnapshot,
    addDoc,
    getDoc,
    doc,
    query,
    limit
} from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { updateDoc, increment } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBNJz4wo8GcVNVZkp_HWWCIq9__QVx2wrM",
    authDomain: "myscho-l.firebaseapp.com",
    projectId: "myscho-l",
    storageBucket: "myscho-l.firebasestorage.app",
    messagingSenderId: "902542961416",
    appId: "1:902542961416:web:4ee2354e8997ed4ee79abd"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ✅ Fonction générique pour récupérer et afficher les cours
async function getCours(collectionRef, containerId, forfait) {
    const space = document.getElementById(containerId);

    // Appliquer une limite en fonction du forfait
    let q = collectionRef;
    if (forfait === "Forfait Gratuit") {
        q = query(collectionRef, limit(3));
    } else if (forfait === "Forfait Standard") {
        q = query(collectionRef, limit(5));
    }

    onSnapshot(q, (snapshot) => {
        snapshot.forEach((docSnap) => {
            const cours = docSnap.data();

            // créer l'élément
            const item = document.createElement("div");
            item.classList.add("cardDesCours");
            item.innerHTML = `
                <i class="iconlivre">📖</i>
                <h4>${cours.name}</h4>
                <div style="display: flex; align-items: center;justify-content:space-between;width: 100%;margin-top:1rem;">
                    <i class="download fa-solid fa-download" title="Télécharger" style="color:rgba(32, 236, 49, 1);"></i>
                    <i class="exercices fa-solid fa-list" title="voir les exercices"></i>
                    <i class="addRecent fa-solid fa-play" title="Lire" ></i>
                </div>
            `;

            // === Exercices ===
            const exercices = item.querySelector(".exercices");
            exercices.addEventListener("click", async (e) => {
                e.stopPropagation();

                let urls = [];
                if (Array.isArray(cours.exercices)) {
                    urls = cours.exercices;
                } else if (typeof cours.exercices === "string") {
                    urls = cours.exercices.split(",").map(u => u.trim());
                }

                const liens = urls.map((url, i) => `
                    <div style="margin: 8px 0;">
                        <a href="${url}" target="_blank" download                   
                            class="exercice-link"
                            data-index="${i}"
                            style="display:inline-block;
                                    padding:6px 12px;
                                    background:#4CAF50;
                                    color:blue;
                                    border-radius:6px;
                                    text-decoration:underline;
                                    font-size:17px;">
                            📥 Exercice ${i + 1}
                        </a>
                    </div>
                `).join("");

                Swal.fire({
                    title: 'Les exercices du ' + cours.name,
                    html: `
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));">
                            ${liens || "<i>Aucun exercice disponible</i>"}
                        </div>
                    `,
                    didOpen: () => {
                        document.querySelectorAll(".exercice-link").forEach(link => {
                            link.addEventListener("click", async (ev) => {
                                const index = ev.currentTarget.dataset.index;
                                const user = auth.currentUser;
                                if (user) {
                                    const StatsDocRef = collection(db, "users", user.uid, "stats");
                                    const statsSnap = await getDocs(StatsDocRef);
                                    if (!statsSnap.empty) {
                                        const firstDoc = statsSnap.docs[0];
                                        await updateDoc(firstDoc.ref, {
                                            ExercicesDownloaded: increment(1),
                                        });
                                        console.log("ExercicesDownloaded +1");
                                        console.log(`Exercice ${parseInt(index) + 1} cliqué : ${ev.currentTarget.href}`);
                                    }
                                }
                            });
                        });
                    }
                });
            });

            // === Lecture ===
            const addRecentBtn = item.querySelector(".addRecent");
            addRecentBtn.addEventListener("click", async (e) => {
                e.stopPropagation();
                const user = auth.currentUser;
                if (user) {
                    await addDoc(collection(db, "users", user.uid, "RecentCourses"), {
                        name: cours.name,
                        nbrchapitre: cours.nbrChapitres,
                        link: cours.cours1,
                    });
                    openPDF(cours.cours1);
                }
            });

            // === Téléchargement ===
            const downloadBtn = item.querySelector(".download");
            downloadBtn.addEventListener("click", async (e) => {
                e.stopPropagation();
                const user = auth.currentUser;
                if (user) {
                    await incrementStats(user);
                    let fileName = cours.name + ".pdf";
                    downloadPDF(cours.cours1, fileName);
                }
            });

            space.appendChild(item);
        });
    });
}

async function incrementStats(user) {
    const StatsDocRef = collection(db, "users", user.uid, "stats");
    const statsSnap = await getDocs(StatsDocRef);

    if (!statsSnap.empty) {
        const firstDoc = statsSnap.docs[0];
        await updateDoc(firstDoc.ref, {
            coursesConsulted: increment(1),
        });
    }
}

function downloadPDF(url, fileName) {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName || "document.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function openPDF(url) {
    window.open(url, "_blank");
}
async function getcoursenfonctiondeclasse() {
    onAuthStateChanged(auth, async (user) => {
        if (!user) return;

        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) return;

        const data = docSnap.data();
        const classe = data.classe;
        const forfait = data.souscription;

        // cacher toutes les sections
        const allSections = document.querySelectorAll('.contenu-lycee .D, .contenu-college .D');
        allSections.forEach(section => section.style.display = "none");

        // ✅ CAS FORFAIT PREMIUM → afficher tout directement
        if (forfait === "Forfait Premium") {
            const lyceePaths = [
                "secondA4", "secondeC4", "secondeD",
                "premiereA4", "premiereC4", "premiereD",
                "terminalA4", "terminalC4", "terminalD"
            ];

            const collegePaths = [
                "sixieme", "cinquieme", "quatrieme", "troisieme"
            ];

            // lycée
            for (const cl of lyceePaths) {
                const col = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", cl);
                const gridId = "grid_lycee_section_" + cl;
                await getCours(col, gridId, forfait);
                document.getElementById(gridId).parentElement.style.display = "block";
            }

            // collège
            for (const cl of collegePaths) {
                const col = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "College", "oNLtg7nyZebcVgRDmWID", cl);
                const gridId = "grid_college_section_" + cl;
                await getCours(col, gridId, forfait);
                document.getElementById(gridId).parentElement.style.display = "block";
            }

            return; // on arrête ici
        }

        // ✅ AUTRES FORFAITS → exécuter le switch
        let path = null;
        let targetGrid = null;

        switch (classe) {
            // === LYCEE ===
            case "secondeA4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "secondA4");
                targetGrid = "grid_lycee_section_secondA4";
                break;

            case "secondeC4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "secondeC4");
                targetGrid = "grid_lycee_section_secondeC4";
                break;

            case "secondeD":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "secondeD");
                targetGrid = "grid_lycee_section_secondeD";
                break;

            case "premiereA4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "premiereA4");
                targetGrid = "grid_lycee_section_premiereA4";
                break;

            case "premiereC4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "premiereC4");
                targetGrid = "grid_lycee_section_premiereC4";
                break;

            case "premiereD":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "premiereD");
                targetGrid = "grid_lycee_section_premiereD";
                break;

            case "terminalA4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "terminalA4");
                targetGrid = "grid_lycee_section_terminalA4";
                break;

            case "terminalC4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "terminalC4");
                targetGrid = "grid_lycee_section_terminalC4";
                break;

            case "terminalD":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "terminalD");
                targetGrid = "grid_lycee_section_terminalD";
                break;

            // === COLLEGE ===
            case "sixieme":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "College", "oNLtg7nyZebcVgRDmWID", "sixieme");
                targetGrid = "grid_college_section_sixieme";
                break;

            case "cinquieme":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "College", "oNLtg7nyZebcVgRDmWID", "cinquieme");
                targetGrid = "grid_college_section_cinquieme";
                break;

            case "quatrieme":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "College", "oNLtg7nyZebcVgRDmWID", "quatrieme");
                targetGrid = "grid_college_section_quatrieme";
                break;

            case "troisieme":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "College", "oNLtg7nyZebcVgRDmWID", "troisieme");
                targetGrid = "grid_college_section_troisieme";
                break;
        }

        if (path && targetGrid) {
            await getCours(path, targetGrid, forfait);
            document.getElementById(targetGrid).parentElement.style.display = "block";
        }
    });
}



getcoursenfonctiondeclasse();
