# Search API教程

WorldQuant Bigdata.com搜索API的综合教程。此笔记本演示如何使用Search API进行带有实体和关键字筛选器的语义文档搜索、查询优化和源提升。

概述

借助搜索API ，您可以基于具有高级过滤功能的文本查询搜索文档。本教程涵盖：

- * *基本搜索* * ：基于文本的语义搜索
- * *实体筛选* * ：按特定实体筛选结果
- * *查询优化* * ：`max_chunks`parameter
- * *源提升* * ：通过`source_boost`- * *响应结构* * ：了解API响应和块数据

# #功能

-基于文本的语义搜索，具有相关性排名
-实体和关键字过滤（ any_of、all_of、none_of ）
-日期范围的时间戳筛选
-源质量控制通过`source_boost`-查询优化技术
-用于参数分析的交互式可视化

# #安装

# # #选项1 ：使用UV （推荐）```bash
# Install UV if not already installed
curl -LsSf https://astral.sh/uv/install.sh | sh

# Install dependencies
cd Search_API
uv pip install -r requirements.txt
```# # #选项2 ：使用pip```bash
cd Search_API
pip install -r requirements.txt
```# #环境设置

1.复制示例环境文件：```bash
cp .env.example .env
```2.编辑`.env`使用您的凭据：```
BRAIN_EMAIL=your_email@example.com
BRAIN_PASSWORD=your_password
```# #快速入门

1.安装依赖项（见上文）
2.设置您的`.env`带有凭据的文件
3.打开笔记本：```bash
jupyter notebook Search_API_Tutorial.ipynb
```4.从顶部依次运行单元格

# # API端点

|终结点|说明|
|----------|-------------|
|`/bigdata/v1/search`|语义文档搜索|
|`/bigdata/v1/search/volume`|文档量聚合（用于优化中的比较） |

# #教程部分

# # # 1.搜索API
带时间戳过滤的基本基于文本的搜索。

# # # 1.1响应结构
了解API响应格式，包括文档结构、块和元数据。

# # # 2.搜索API中的高级选项：过滤器和排名
在本节中，我们将详细介绍筛选条件和排名。

# # # 3.查询块大小：最佳实践
请求多少个区块，以及这如何影响质量和覆盖范围。

# # # 4.源提升：控制源质量
如何优先考虑优质资源以及与承保范围的权衡。

# # # 5.新鲜度对体积分布的影响
我们比较了FRESHNESS_BOOST = 0与FRESHNESS_BOOST = 10 ，以及这如何改变结果的时间分布。

# # # 5.使用实体筛选器搜索API
按特定实体ID筛选搜索结果。

# # # 6.重排和阈值对相关性分布的影响
比较三种配置显示了相关性分数的分布如何变化。

# #关键参数

搜索API

|参数|描述|推荐|
|-----------|-------------|-------------|
|`filters`|通用筛选设置，包括时间戳、源或实体等。| |
|`auto_enrich_filters`|从文本自动提取实体|`False`（完全控制） |
|`ranking_params`|对影响排名算法和确定区块相关性的参数进行分组。|下文描述|
|`max_chunks`|要检索的最大块数|从100-500开始|


# # #实体筛选器

用于检索识别实体的区块的实体筛选器。

|模式|描述|
|------|-------------|
|`any_of`|匹配列表中的任何实体|
|`all_of`|匹配列表中的所有实体|
|`none_of`|排除列表中的实体|

# # #排名参数

|参数|描述|默认值|
|-----------|-------------|---------|
|`freshness_boost`|近期文档的Boost | 0-10 |
|`source_boost`|高级资源的加成| 0-10 （默认1.0 ） |
|`reranker`|使用相关性阈值重新排序|默认启用|
|`threshold`|相关性分数筛选器（ 0.0-1.0 ） | 0.2 （更高=更少但更相关） |

# #重要提示

1. * *参数验证* * ：提供程序API不完全覆盖参数验证。 确保正确编写参数。请参阅[official documentation](https://docs.bigdata.com/api-reference/search/search-documents).

2. * *挑战要求* * ：对于查询2021年至2022年的数据，`freshness_boost`参数必须设置为0。 这可确保在没有近期偏差的情况下检索历史数据。

3. * *区块按相关性排序* * ： API返回从最相关到最不相关的排序区块。增加`max_chunks`逐渐添加不太相关的块。

4. * *质量与数量权衡* * ：更高`max_chunks`=数据更多，但平均质量较低。较低`max_chunks`=数据更少，但平均质量更高。

# #文件结构```
Search_API/
├── Search_API_Tutorial.ipynb    # Main tutorial notebook
├── api_helpers.py                # Helper functions for search and visualization
├── print_helpers.py              # Pretty printing utilities
├── requirements.txt              # Python dependencies
├── .env.example                  # Environment variables template
└── README.md                     # This file
```# #辅助函数

# # # print_helpers.py
-`print_search_results()`：漂亮的打印搜索API结果

# # # api_helpers.py
-`run_search()`：执行单个搜索查询
-`grid_parameter_search()`：对参数运行网格搜索
-`get_volume_dataframe()`：获取卷数据进行比较（用于优化）
-`plot_freshness_comparison()`：通过FRESHNESS_BOOST值可视化
-`plot_source_distribution()`：按SOURCE_BOOST分析源分布
-`plot_source_rank_distribution()`：分析源排名分布
-`plot_chunks_vs_max_chunks()`：可视化检索到的块与max_chunks参数

# #文档
- * *搜索API参考* * ： https://docs.bigdata.com/api-reference/search/search-documents

# #示例

# # #基本搜索```python
search_query = {
    "query": {
        "text": "Global semiconductor shortage impacts",
        "auto_enrich_filters": False,
        "filters": {
            "timestamp": {
                "start": "2021-01-01T00:00:00Z",
                "end": "2021-12-30T23:59:59Z"
            }
        },
        "ranking_params": {
            "freshness_boost": 0
        },
        "max_chunks": 10
    }
}

response = session.post(SEARCH_ENDPOINT, json=search_query)
data = response.json()
```# # #使用实体筛选器搜索```python
search_with_entity = {
    "query": {
        "text": "Global semiconductor shortage impacts",
        "auto_enrich_filters": False,
        "filters": {
            "timestamp": {
                "start": "2021-01-01T00:00:00Z",
                "end": "2021-12-30T23:59:59Z"
            },
            "entity": {
                "any_of": ["D8442A"]  # Apple Inc
            }
        },
        "ranking_params": {
            "freshness_boost": 0
        },
        "max_chunks": 10
    }
}
```# #许可证

本教程是WorldQuant Bigdata.com API教程集的一部分。