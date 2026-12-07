


        /* ===================================================== */
        /* CONFIG */
        /* ===================================================== */


        const API =
            "https://boss-code-magazine-api.dezthareason4ever.workers.dev";


        pdfjsLib.GlobalWorkerOptions.workerSrc =
            "vendor/pdf.worker.min.js";



        /* ===================================================== */
        /* LEGACY ISSUE 26 */
        /* ===================================================== */


        const legacyIssues = [

            {

                id:
                    "legacy-26",

                title:
                    "BOSS CODE Magazine",

                issue_date:
                    "Issue 26",

                description:
                    "",

                issue_url:
                    "reader.html?pdf=CORMEGA%2026.pdf",

                pdf_file:
                    "CORMEGA 26.pdf",

                cover_url:"https://bosscodemedia.com/media/magazine/issue-page-1.webp",

                published:
                    1,

                featured:
                    0,

                sort_order:
                    26

            }

        ];



        /* ===================================================== */
        /* HELPERS */
        /* ===================================================== */


        function esc(
            value
        ) {

            return String(
                value ?? ""
            )
                .replace(
                    /&/g,
                    "&amp;"
                )
                .replace(
                    /</g,
                    "&lt;"
                )
                .replace(
                    />/g,
                    "&gt;"
                )
                .replace(
                    /"/g,
                    "&quot;"
                )
                .replace(
                    /'/g,
                    "&#039;"
                );

        }



        function normalizeUrl(
            value
        ) {

            return String(
                value || ""
            ).trim();

        }



        /* ===================================================== */
        /* LOAD BACKEND MAGAZINES */
        /* ===================================================== */


        async function loadMagazines() {

            const loading =
                document.getElementById(
                    "loadingLibrary"
                );


            const errorBox =
                document.getElementById(
                    "errorBox"
                );


            try {

                const response =
                    await fetch(
                        API + "/magazines",
                        {
                            method:
                                "GET",

                            cache:
                                "no-store"
                        }
                    );


                const data =
                    await response.json();


                if (
                    !response.ok ||
                    data.success === false
                ) {

                    throw Error(
                        data.error ||
                        "Could not load magazines."
                    );

                }


                const cloudIssues =
                    Array.isArray(
                        data.data
                    )
                        ? data.data
                        : [];


                const combined =
                    mergeIssues(
                        cloudIssues,
                        legacyIssues
                    );


                renderMagazines(
                    combined
                );


                loading.style.display =
                    "none";

            }
            catch (error) {

                console.error(
                    error
                );


                loading.style.display =
                    "none";


                errorBox.style.display =
                    "block";


                errorBox.textContent =
                    "The online magazine library could not be reached. Issue 26 is still available below.";


                renderMagazines(
                    legacyIssues
                );

            }

        }



        /* ===================================================== */
        /* MERGE CLOUD + LEGACY */
        /* ===================================================== */


        function mergeIssues(
            cloudIssues,
            legacyIssues
        ) {

            const result =
                [...cloudIssues];


            legacyIssues.forEach(
                legacy => {

                    const duplicate =
                        result.some(
                            item => {

                                const label =
                                    String(
                                        item.issue_date || ""
                                    )
                                        .toLowerCase()
                                        .trim();


                                const legacyLabel =
                                    String(
                                        legacy.issue_date || ""
                                    )
                                        .toLowerCase()
                                        .trim();


                                return (
                                    label ===
                                    legacyLabel
                                );

                            }
                        );


                    if (!duplicate) {

                        result.push(
                            legacy
                        );

                    }

                }
            );


            return result;

        }



        /* ===================================================== */
        /* RENDER LIBRARY */
        /* ===================================================== */


        function renderMagazines(
            magazines
        ) {

            const grid =
                document.getElementById(
                    "issueGrid"
                );


            if (
                !magazines ||
                !magazines.length
            ) {

                grid.innerHTML =
                    '<div class="loading-library">No magazine issues are currently published.</div>';

                return;

            }


            grid.innerHTML =
                magazines
                    .map(
                        item => {

                            const id =
                                String(
                                    item.id
                                )
                                    .replace(
                                        /[^a-zA-Z0-9_-]/g,
                                        ""
                                    );


                            const title =
                                item.title ||
                                "BOSS CODE Magazine";


                            const issueLabel =
                                item.issue_date ||
                                "Magazine Issue";


                            const description =
                                item.description ||
                                "";


                            const issueUrl =
                                normalizeUrl(
                                    item.issue_url
                                );


                            const coverUrl =
                                normalizeUrl(
                                    item.cover_url
                                );


                            const pdfFile =
                                normalizeUrl(
                                    item.pdf_file
                                );


                            let coverHtml =
                                "";


                            if (coverUrl) {

                                coverHtml = `

                                    <img
                                        class="cover-image"
                                        src="${esc(coverUrl)}"
                                        alt="${esc(issueLabel)} cover"
                                        loading="lazy"
                                    >

                                `;

                            }
                            else if (pdfFile) {

                                coverHtml = `

                                    <div
                                        class="loading-cover"
                                        id="loading-${id}"
                                    >
                                        Loading Cover...
                                    </div>

                                    <canvas
                                        class="cover-canvas"
                                        id="canvas-${id}"
                                        style="display:none;"
                                    ></canvas>

                                `;

                            }
                            else {

                                coverHtml = `

                                    <div class="loading-cover">
                                        Cover unavailable
                                    </div>

                                `;

                            }


                            return `

                                <article class="issue-card">


                                    <div class="cover-wrap">

                                        ${coverHtml}

                                    </div>


                                    <div class="issue-info">


                                        <h3 class="issue-title">

                                            ${esc(title)}

                                        </h3>


                                        <p class="issue-subtitle">

                                            ${esc(issueLabel)}

                                        </p>


                                        ${
                                            description
                                                ? `
                                                <p class="issue-description">
                                                    ${esc(description)}
                                                </p>
                                                `
                                                : ""
                                        }


                                        <a
                                            href="${esc(issueUrl)}"
                                            class="read-button"
                                            aria-label="Read ${esc([title, issueLabel].filter(Boolean).join(' — '))}"
                                        >
                                            READ ISSUE
                                        </a>


                                    </div>


                                </article>

                            `;

                        }

                    )
                    .join("");


            magazines.forEach(
                item => {

                    if (
                        item.pdf_file &&
                        !item.cover_url
                    ) {

                        loadPdfCover(
                            item
                        );

                    }

                }
            );

        }



        /* ===================================================== */
        /* LEGACY PDF COVER */
        /* ===================================================== */


        async function loadPdfCover(
            item
        ) {

            const id =
                String(
                    item.id
                )
                    .replace(
                        /[^a-zA-Z0-9_-]/g,
                        ""
                    );


            const canvas =
                document.getElementById(
                    "canvas-" + id
                );


            const loading =
                document.getElementById(
                    "loading-" + id
                );


            if (
                !canvas ||
                !loading
            ) {

                return;

            }


            try {

                const pdf =
                    await pdfjsLib
                        .getDocument({url:item.pdf_file,isEvalSupported:false,disableStream:true,disableAutoFetch:true,rangeChunkSize:524288})
                        .promise;


                const firstPage =
                    await pdf.getPage(
                        1
                    );


                const viewport =
                    firstPage.getViewport({
                        scale:
                            1.2
                    });


                const context =
                    canvas.getContext(
                        "2d"
                    );


                canvas.width =
                    viewport.width;


                canvas.height =
                    viewport.height;


                await firstPage
                    .render({

                        canvasContext:
                            context,

                        viewport:
                            viewport

                    })
                    .promise;


                await pdf.destroy();
                loading.style.display =
                    "none";


                canvas.style.display =
                    "block";

            }
            catch (error) {

                console.error(
                    error
                );


                loading.textContent =
                    "Cover unavailable";

            }

        }



        /* ===================================================== */
        /* START */
        /* ===================================================== */


        loadMagazines();


    
