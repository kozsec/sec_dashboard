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
        const selected = { major_category: "", middle_category: "", minor_category: "" };
        const definitions = [
            { key: "major_category", label: "大カテゴリ" },
            { key: "middle_category", label: "中カテゴリ" },
            { key: "minor_category", label: "小カテゴリ" }
        ];
        const selects = {};

        definitions.forEach(({ key, label }, index) => {
            const section = document.createElement("section");
            section.className = "article-filter-section";
            const heading = document.createElement("h3");
            heading.textContent = label;
            const select = document.createElement("select");
            select.className = "article-category-select";
            select.setAttribute("aria-label", label);
            select.addEventListener("change", () => {
                selected[key] = select.value;
                if (key === "major_category") {
                    selected.middle_category = "";
                    selected.minor_category = "";
                } else if (key === "middle_category") {
                    selected.minor_category = "";
                }
                updateFilters();
                render();
            });
            selects[key] = select;
            section.append(heading, select);
            filters.appendChild(section);
        });

        function matchingArticles(level) {
            return articles.filter(article =>
                (!selected.major_category || article.major_category === selected.major_category) &&
                (level < 2 || !selected.middle_category || article.middle_category === selected.middle_category) &&
                (level < 3 || !selected.minor_category || article.minor_category === selected.minor_category)
            );
        }

        function updateFilters() {
            definitions.forEach(({ key }, index) => {
                const select = selects[key];
                const previous = selected[key];
                const available = matchingArticles(index).map(article => article[key]).filter(Boolean);
                const values = [...new Set(available)].sort((a, b) => a.localeCompare(b, "ja"));
                select.replaceChildren();
                const placeholder = document.createElement("option");
                placeholder.value = "";
                placeholder.textContent = `${definitions[index].label}を選択`;
                select.appendChild(placeholder);
                values.forEach(value => {
                    const option = document.createElement("option");
                    option.value = value;
                    option.textContent = value;
                    select.appendChild(option);
                });
                if (values.includes(previous)) select.value = previous;
                else selected[key] = "";
                select.disabled = index > 0 && !selected[definitions[index - 1].key];
            });
        }

        const clear = document.createElement("button");
        clear.type = "button";
        clear.className = "article-clear";
        clear.textContent = "検索・カテゴリ条件をクリア ↺";
        clear.addEventListener("click", () => {
            Object.keys(selected).forEach(key => selected[key] = "");
            search.value = "";
            updateFilters();
            render();
        });

        const count = document.createElement("p");
        count.className = "article-count";
        const results = document.createElement("div");
        results.className = "article-results";

        function render() {
            const keyword = search.value.trim().toLocaleLowerCase("ja");
            const filtered = articles.filter(article => {
                const searchable = [article.title, article.description, article.major_category, article.middle_category, article.minor_category].join(" ").toLocaleLowerCase("ja");
                return searchable.includes(keyword)
                    && (!selected.major_category || article.major_category === selected.major_category)
                    && (!selected.middle_category || article.middle_category === selected.middle_category)
                    && (!selected.minor_category || article.minor_category === selected.minor_category);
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
                const categories = document.createElement("div");
                [article.major_category, article.middle_category, article.minor_category].filter(Boolean).forEach(value => {
                    const tag = document.createElement("span");
                    tag.className = "article-category";
                    tag.textContent = value;
                    categories.appendChild(tag);
                });
                const updated = document.createElement("span");
                updated.className = "article-updated";
                updated.textContent = `最終更新：${article.last_updated || "未確認"}`;
                item.append(link, description, categories, updated);
                results.appendChild(item);
            });
        }

        container.append(search, filters, clear, count, results);
        search.addEventListener("input", render);
        updateFilters();
        render();
    })
    .catch(error => {
        const message = document.createElement("p");
        message.className = "error";
        message.textContent = "記事一覧を読み込めませんでした。";
        document.getElementById("article-list").appendChild(message);
        console.error("Failed to load config/articles.json:", error);
    });
