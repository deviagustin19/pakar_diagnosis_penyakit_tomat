
const daftar = document.getElementById("daftarGejala");
const jumlah = document.getElementById("jumlahDipilih");
const tombol = document.getElementById("proses");
const areaHasil = document.getElementById("hasil");
const isiHasil = document.getElementById("hasilIsi");
const imageDialog = document.getElementById("diagnosisImageDialog");
const imageDialogClose = document.getElementById("closeDiagnosisImageDialog");
const resultImage = document.getElementById("diagnosisResultImage");
const imageTitle = document.getElementById("diagnosisImageTitle");
const imageProbability = document.getElementById("diagnosisImageProbability");
const imageCareList = document.getElementById("diagnosisImageCareList");
const imageCareCaution = document.getElementById("diagnosisImageCareCaution");
const bayesToggle = document.getElementById("showBayesSteps");
const bayesCalculation = document.getElementById("bayesCalculation");

imageDialogClose.addEventListener("click",function(){
    imageDialog.close();
});

bayesToggle.addEventListener("click",function(){
    const isExpanded = bayesToggle.getAttribute("aria-expanded") === "true";
    bayesToggle.setAttribute("aria-expanded",String(!isExpanded));
    bayesCalculation.hidden = isExpanded;
    bayesToggle.textContent = t(
        isExpanded ? "diagnosis.bayesButton" : "diagnosis.bayesHide"
    );
});

imageDialog.addEventListener("click",function(event){
    if(event.target === imageDialog){
        imageDialog.close();
    }
});

function tampilkanPanduanPerawatan(kode){
    imageCareList.replaceChildren();
    CARE_GUIDES[kode][getLanguage()].forEach(function(rekomendasi){
        const item = document.createElement("li");
        item.textContent = rekomendasi;
        imageCareList.appendChild(item);
    });
    imageCareCaution.textContent = t("diseases.careCaution");
}

function formatNilaiBayes(nilai){
    return Number(nilai).toLocaleString(
        getLanguage() === "en" ? "en-US" : "id-ID",
        {maximumSignificantDigits:6}
    );
}

function buatElemen(tag,nilai){
    const element = document.createElement(tag);
    element.textContent = nilai;
    return element;
}

function tampilkanLangkahBayes(kodeDipilih,hasil){
    const rincian = hitungRincianBayes(kodeDipilih);
    if(!rincian || rincian.langkah.length === 0){
        throw new Error("Bayes calculation details are unavailable for the selected symptoms.");
    }

    bayesCalculation.replaceChildren();
    const judul = buatElemen("h3",t("diagnosis.bayesTitle"));
    judul.id = "bayesCalculationTitle";
    bayesCalculation.append(
        judul,
        buatElemen("p",t("diagnosis.bayesFormula"))
    );

    rincian.langkah.forEach((langkah,index) => {
        const bagian = document.createElement("section");
        bagian.className = "diagnosis-bayes-step";
        const gejala = t("symptom." + langkah.gejala);
        bagian.appendChild(buatElemen(
            "h4",
            t("diagnosis.bayesStepTitle",{
                number:index + 1,
                symptom:langkah.gejala + " — " + gejala
            })
        ));

        const tableWrap = document.createElement("div");
        tableWrap.className = "diagnosis-bayes-table-wrap";
        const table = document.createElement("table");
        table.className = "diagnosis-bayes-table";
        const head = document.createElement("thead");
        const headerRow = document.createElement("tr");
        [
            "diagnosis.bayesDisease",
            "diagnosis.bayesPrior",
            "diagnosis.bayesLikelihood",
            "diagnosis.bayesNumerator",
            "diagnosis.bayesPosterior"
        ].forEach(key => {
            const cell = buatElemen("th",t(key));
            cell.scope = "col";
            headerRow.appendChild(cell);
        });
        head.appendChild(headerRow);
        table.appendChild(head);

        const body = document.createElement("tbody");
        langkah.penyakit.forEach(penyakit => {
            const row = document.createElement("tr");
            if(index === rincian.langkah.length - 1 &&
               penyakit.kode === hasil[0].kode){
                row.className = "diagnosis-bayes-top-result";
            }

            row.appendChild(buatElemen("th",penyakit.kode));
            row.lastElementChild.scope = "row";
            row.appendChild(buatElemen(
                "td",
                formatNilaiBayes(penyakit.prior)
            ));
            row.appendChild(buatElemen(
                "td",
                formatNilaiBayes(penyakit.likelihood)
            ));
            row.appendChild(buatElemen(
                "td",
                formatNilaiBayes(penyakit.likelihood) + " × " +
                    formatNilaiBayes(penyakit.prior) + " = " +
                    formatNilaiBayes(penyakit.pembilang)
            ));

            const posterior = document.createElement("td");
            posterior.append(
                buatElemen(
                    "span",
                    formatNilaiBayes(penyakit.pembilang) + " ÷ " +
                        formatNilaiBayes(langkah.penyebut)
                ),
                document.createElement("br"),
                buatElemen(
                    "strong",
                    "= " + formatPersentase(penyakit.posterior * 100) + "%"
                )
            );
            row.appendChild(posterior);
            body.appendChild(row);
        });
        table.appendChild(body);
        tableWrap.appendChild(table);
        bagian.appendChild(tableWrap);

        const terms = langkah.penyakit.map(penyakit =>
            formatNilaiBayes(penyakit.pembilang)
        ).join(" + ");
        bagian.appendChild(buatElemen(
            "p",
            t("diagnosis.bayesDenominator",{
                terms:terms,
                value:formatNilaiBayes(langkah.penyebut)
            })
        ));
        bayesCalculation.appendChild(bagian);
    });
}

const session = JSON.parse(localStorage.getItem("tomato_session") || "null");
if(!session){
    window.location.replace("index.html");
}else if(typeof DATA_GEJALA === "undefined" ||
         typeof DATA_PENYAKIT === "undefined"){

    daftar.textContent = t("diagnosis.dataError");
    tombol.disabled = true;

}else{
    DATA_GEJALA.forEach(g => {
        const label = document.createElement("label");
        label.className = "gejala-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = g.kode;

        const isi = document.createElement("div");

        const kode = document.createElement("b");
        kode.textContent = g.kode;

        const nama = document.createElement("p");
        nama.textContent = t("symptom." + g.kode);
        nama.dataset.i18n = "symptom." + g.kode;

        isi.append(kode,nama);
        label.append(checkbox,isi);
        daftar.appendChild(label);

        checkbox.addEventListener("change",hitungPilihan);
    });

    function hitungPilihan(){
        const jumlahDipilih = document.querySelectorAll('.gejala-item input:checked').length;
        jumlah.dataset.i18nCount = jumlahDipilih;
        jumlah.textContent = t("diagnosis.selected",{
            count:jumlahDipilih
        });
    }

    tombol.addEventListener("click",function(){
        const kodeDipilih = Array.from(
            document.querySelectorAll('.gejala-item input:checked')
        ).map(x => x.value);

        if(kodeDipilih.length === 0){
            alert(t("diagnosis.noSymptoms"));
            return;
        }

        const hasil = hitungDiagnosis(kodeDipilih);
        if(hasil.length === 0){
            alert(t("diagnosis.unknown"));
            return;
        }
        tampilkanHasil(hasil,kodeDipilih);
    });

    function tampilkanHasil(hasil,kodeDipilih){
        areaHasil.hidden = false;
        isiHasil.innerHTML = "";
        bayesCalculation.hidden = true;
        bayesToggle.setAttribute("aria-expanded","false");
        bayesToggle.textContent = t("diagnosis.bayesButton");
        const penyakitTertinggi = hasil[0];

        hasil.forEach((p,index)=>{
            const card = document.createElement("div");
            card.className = "hasil-card";

            const namaPenyakit = t("disease." + p.kode + ".name");
            const nama = document.createElement("h3");
            nama.textContent =
                (index === 0 ? "🏆 " : "") + namaPenyakit;
            nama.dataset.diseaseCode = p.kode;
            nama.dataset.leading = index === 0 ? "true" : "false";

            const namaIndonesia = document.createElement("p");
            namaIndonesia.textContent = t("disease." + p.kode + ".localName");
            namaIndonesia.dataset.i18n = "disease." + p.kode + ".localName";
            namaIndonesia.dataset.localNameCode = p.kode;
            namaIndonesia.hidden = namaPenyakit === namaIndonesia.textContent;

            const kode = document.createElement("p");
            kode.textContent = t("diagnosis.code",{code:p.kode});
            kode.dataset.resultCode = p.kode;

            const persen = document.createElement("p");
            persen.dataset.resultPercent = p.persentase;
            persen.textContent = t("diagnosis.probability",{
                value:formatPersentase(persen.dataset.resultPercent)
            });

            const bar = document.createElement("div");
            bar.className = "probabilitas";

            const fill = document.createElement("div");
            fill.style.width = p.persentase + "%";

            bar.appendChild(fill);
            card.append(nama,namaIndonesia,kode,persen,bar);
            isiHasil.appendChild(card);
        });

        const catatan = document.createElement("p");
        catatan.className = "peringatan";
        catatan.textContent = t("diagnosis.resultNote");
        catatan.dataset.i18n = "diagnosis.resultNote";

        isiHasil.appendChild(catatan);

        const riwayat = JSON.parse(
            localStorage.getItem("riwayat_diagnosis") || "[]"
        );

        const waktuDiagnosis = new Date();
        riwayat.unshift({
            tanggal:waktuDiagnosis.toLocaleString(
                getLanguage() === "en" ? "en-US" : "id-ID"
            ),
            timestamp:waktuDiagnosis.toISOString(),
            gejala:kodeDipilih,
            hasil:hasil
        });

        localStorage.setItem(
            "riwayat_diagnosis",
            JSON.stringify(riwayat)
        );

        const namaPenyakitTertinggi = t(
            "disease." + penyakitTertinggi.kode + ".name"
        );
        resultImage.src = GAMBAR_PENYAKIT[penyakitTertinggi.kode];
        resultImage.alt = namaPenyakitTertinggi;
        imageTitle.textContent = namaPenyakitTertinggi;
        imageTitle.dataset.diseaseCode = penyakitTertinggi.kode;
        imageProbability.dataset.resultPercent = penyakitTertinggi.persentase;
        imageProbability.textContent = t("diagnosis.probability",{
            value:formatPersentase(penyakitTertinggi.persentase)
        });
        tampilkanPanduanPerawatan(penyakitTertinggi.kode);
        tampilkanLangkahBayes(kodeDipilih,hasil);

        areaHasil.scrollIntoView({behavior:"smooth"});
        imageDialog.showModal();
    }

    window.addEventListener("tomato-language-changed",function(){
        bayesToggle.textContent = t(
            bayesToggle.getAttribute("aria-expanded") === "true"
                ? "diagnosis.bayesHide"
                : "diagnosis.bayesButton"
        );
        const selectedSymptoms = Array.from(
            document.querySelectorAll(".gejala-item input:checked")
        ).map(input => input.value);
        const currentResults = Array.from(
            document.querySelectorAll(".hasil-card [data-result-percent]")
        );
        if(currentResults.length && selectedSymptoms.length){
            const results = currentResults.map(element => ({
                kode:element.closest(".hasil-card").querySelector("[data-result-code]").dataset.resultCode,
                persentase:Number(element.dataset.resultPercent)
            }));
            tampilkanLangkahBayes(selectedSymptoms,results);
        }

        const imageDiseaseCode = imageTitle.dataset.diseaseCode;
        if(imageDiseaseCode){
            const namaPenyakit = t("disease." + imageDiseaseCode + ".name");
            imageTitle.textContent = namaPenyakit;
            resultImage.alt = namaPenyakit;
            imageProbability.textContent = t("diagnosis.probability",{
                value:formatPersentase(imageProbability.dataset.resultPercent)
            });
            tampilkanPanduanPerawatan(imageDiseaseCode);
        }

        document.querySelectorAll(".hasil-card h3[data-disease-code]").forEach(element => {
            const namaPenyakit = t("disease." + element.dataset.diseaseCode + ".name");
            element.textContent =
                (element.dataset.leading === "true" ? "🏆 " : "") +
                namaPenyakit;
            const namaLokal = element.parentElement.querySelector("[data-local-name-code]");
            if(namaLokal){
                namaLokal.textContent = t("disease." + namaLokal.dataset.localNameCode + ".localName");
                namaLokal.hidden = namaPenyakit === namaLokal.textContent;
            }
        });
        document.querySelectorAll(".hasil-card [data-result-code]").forEach(element => {
            element.textContent = t("diagnosis.code",{
                code:element.dataset.resultCode
            });
        });
        document.querySelectorAll(".hasil-card [data-result-percent]").forEach(element => {
            element.textContent = t("diagnosis.probability",{
                value:formatPersentase(element.dataset.resultPercent)
            });
        });
        hitungPilihan();
    });

    function formatPersentase(nilai){
        return Number(nilai).toLocaleString(
            getLanguage() === "en" ? "en-US" : "id-ID",
            {minimumFractionDigits:2,maximumFractionDigits:2}
        );
    }
}
