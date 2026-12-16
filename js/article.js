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
        const count = document.createElement("p");
        count.className = "article-count";
        const results = document.createElement("div");
        results.className = "article-tree";

        function createGroup(label, className) {
            const details = document.createElement("details");
            details.className = className;
            const summary = document.createElement("summary");
            summary.textContent = label;
            details.appendChild(summary);
            return details;
        }

        function render() {
            const keyword = search.value.trim().toLocaleLowerCase("ja");
            const filtered = articles.filter(article => {
                const searchable = [
                    article.title, article.description, article.major_category,
                    article.middle_category, article.minor_category
                ].filter(Boolean).join(" ").toLocaleLowerCase("ja");
                return searchable.includes(keyword);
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
            const groups = new Map();
            filtered.forEach(article => {
                const major = article.major_category || "未分類";
                const middle = article.middle_category || "その他";
                if (!groups.has(major)) groups.set(major, new Map());
                if (!groups.get(major).has(middle)) groups.get(major).set(middle, []);
                groups.get(major).get(middle).push(article);
            });
            [...groups.keys()].sort((a, b) => a.localeCompare(b, "ja")).forEach(major => {
                const majorGroup = createGroup(major, "article-major");
                if (keyword) majorGroup.open = true;
                [...groups.get(major).keys()].sort((a, b) => a.localeCompare(b, "ja")).forEach(middle => {
                    const middleGroup = createGroup(middle, "article-middle");
                    if (keyword) middleGroup.open = true;
                    groups.get(major).get(middle).sort((a, b) => a.title.localeCompare(b.title, "ja")).forEach(article => {
                        const item = document.createElement("div");
                        item.className = "article-tree-item";
                        const link = document.createElement("a");
                        link.href = article.url;
                        link.textContent = article.title;
                        item.appendChild(link);
                        if (article.description) {
                            const description = document.createElement("p");
                            description.className = "article-tree-description";
                            description.textContent = article.description;
                            item.appendChild(description);
                        }
                        const updated = document.createElement("span");
                        updated.className = "article-updated";
                        updated.textContent = `最終更新：${article.last_updated || "未確認"}`;
                        item.appendChild(updated);
                        middleGroup.appendChild(item);
                    });
                    majorGroup.appendChild(middleGroup);
                });
                results.appendChild(majorGroup);
            });
        }
        container.append(search, count, results);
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
