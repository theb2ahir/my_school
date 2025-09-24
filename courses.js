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
async function getCours(collectionRef, containerId) {
    const space = document.getElementById(containerId);
    onSnapshot(collectionRef, (snapshot) => {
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

            const exercices = item.querySelector(".exercices");
            exercices.addEventListener("click", async (e) => {
                e.stopPropagation();

                // imaginons que cours.exercices soit ta chaîne avec les urls séparées par virgule
                const urls = cours.exercices ? cours.exercices.split(",") : [];

                // Générer les liens stylisés
                const liens = urls.map((url, i) => {
                    url = url.trim(); // enlever espaces inutiles
                    return `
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
                `;


                }).join("");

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
                                    } else {
                                        console.log("No stats document");
                                    }
                                }
                            });
                        });
                    }
                });
            });

            // bouton lecture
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
                    console.log("RecentCourses added successfully");
                    // ouvrir le PDF
                    openPDF(cours.cours1);
                }
            });

            // bouton téléchargement
            const downloadBtn = item.querySelector(".download");
            downloadBtn.addEventListener("click", async (e) => {
                e.stopPropagation();
                const user = auth.currentUser;
                if (user) {
                    // compteur stats
                    await incrementStats(user);

                    // téléchargement
                    let fileName = cours.name + ".pdf";
                    downloadPDF(cours.cours1, fileName);
                }
            });

            // ajouter l'item au DOM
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
        console.log("coursesConsulted +1");
    } else {
        console.log("No stats document");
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

        // Cacher toutes les sections (.D)
        const allSections = document.querySelectorAll('.contenu-lycee .D, .contenu-college .D');
        allSections.forEach(section => section.style.display = "none");

        // Variable pour stocker la grille à remplir
        let targetGrid = null;
        let path = null;

        switch (classe) {
            case "secondeA4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "secondA4");
                targetGrid = "grid_lycee_section_secondeA4";
                break;

            case "secondeCD":
                // Deux grilles à afficher
                await getCours(collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "secondeD"), "grid_lycee_section_secondeD");
                await getCours(collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "secondeC4"), "grid_lycee_section_secondeC4");

                document.getElementById("secondD").style.display = "block";
                document.getElementById("secondC4").style.display = "block";
                return;

            case "premiereA4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "premiereA4");
                targetGrid = "grid_lycee_section_premiereA4";
                break;

            case "premiereC4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "premiereC4");
                targetGrid = "grid_lycee_section_premiereC4";
                break;

            case "terminalA4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "terminalA4");
                targetGrid = "grid_lycee_section_terminalA4";
                break;

            case "terminalC4":
                path = collection(db, "Parcours", "Ja5uLjAphmST6pj39hHv", "lycee", "5RSQraTk7FfdQmkhP1V4", "terminalC4");
                targetGrid = "grid_lycee_section_terminalC4";
                break;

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
            await getCours(path, targetGrid);
            // Affiche le parent .D de la grille
            document.getElementById(targetGrid).parentElement.style.display = "block";
        }
    });
}


getcoursenfonctiondeclasse();




