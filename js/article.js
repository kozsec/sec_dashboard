fetch("./config/articles.json")
    .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    })
    .then(articles => {
        const container = document.getElementById("article-list");
        const search = document.createElement("input");
        search.type = "search";
        search.className = "article-search";
        search.placeholder = "記事名・カテゴリ・キーワードで検索";
        search.setAttribute("aria-label", "記事を検索");

        const filters = document.createElement("div");
        filters.className = "article-filters";
        const selected = { major_category: new Set(), sub_category: new Set() };
        const definitions = [
            { key: "major_category", label: "大カテゴリ" },
            { key: "sub_category", label: "中カテゴリ" }
        ];

        definitions.forEach(({ key, label }) => {
            const section = document.createElement("section");
            section.className = "article-filter-section";
            const heading = document.createElement("h3");
            heading.textContent = label;
            const options = document.createElement("div");
            options.className = "article-filter-options";
            [...new Set(articles.map(article => article[key]).filter(Boolean))]
                .sort((a, b) => a.localeCompare(b, "ja"))
                .forEach(value => {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "article-filter-button";
                    button.textContent = value;
                    button.setAttribute("aria-pressed", "false");
                    button.addEventListener("click", () => {
                        if (selected[key].has(value)) selected[key].delete(value);
                        else selected[key].add(value);
                        button.classList.toggle("is-selected", selected[key].has(value));
                        button.setAttribute("aria-pressed", String(selected[key].has(value)));
                        render();
                    });
                    options.appendChild(button);
                });
            section.append(heading, options);
            filters.appendChild(section);
        });

        const clear = document.createElement("button");
        clear.type = "button";
        clear.className = "article-clear";
        clear.textContent = "検索・カテゴリ条件をクリア ↺";
        clear.addEventListener("click", () => {
            selected.major_category.clear();
            selected.sub_category.clear();
            filters.querySelectorAll("button").forEach(button => {
                button.classList.remove("is-selected");
                button.setAttribute("aria-pressed", "false");
            });
            search.value = "";
            render();
        });

        const count = document.createElement("p");
        count.className = "article-count";
        const results = document.createElement("div");
        results.className = "article-results";

        function render() {
            const keyword = search.value.trim().toLocaleLowerCase("ja");
            const filtered = articles.filter(article => {
                const searchable = [article.title, article.description, article.major_category, article.sub_category].join(" ").toLocaleLowerCase("ja");
                return searchable.includes(keyword)
                    && (selected.major_category.size === 0 || selected.major_category.has(article.major_category))
                    && (selected.sub_category.size === 0 || selected.sub_category.has(article.sub_category));
            });
            count.textContent = `${filtered.length} / ${articles.length} 件`;
            results.replaceChildren();
            if (!filtered.length) {
                const empty = document.createElement("p");
                empty.className = "article-empty";
                empty.textContent = "条件に一致する記事はありません。";
                results.appendChild(empty);
                return;
            }
            filtered.forEach(article => {
                const item = document.createElement("article");
                item.className = "article-result";
                const link = document.createElement("a");
                link.href = article.url;
                link.textContent = article.title;
                const description = document.createElement("p");
                description.textContent = article.description || "";
                const major = document.createElement("span");
                major.className = "article-category";
                major.textContent = article.major_category;
                const minor = document.createElement("span");
                minor.className = "article-category";
                minor.textContent = article.sub_category;
                item.append(link, description, major, minor);
                results.appendChild(item);
            });
        }

        container.append(search, filters, clear, count, results);
        search.addEventListener("input", render);
        render();
    })
    .catch(error => {
        const message = document.createElement("p");
        message.className = "error";
        message.textContent = "記事一覧を読み込めませんでした。";
        document.getElementById("article-list").appendChild(message);
        console.error("Failed to load config/articles.json:", error);
    });
