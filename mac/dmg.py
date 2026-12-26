# 安装盘打开以后的样子：左边是E席，右边是“应用程序”，中间一段路线图通过去
files = ["build/E席.app"]
symlinks = {"应用程序": "/Applications"}
icon = "build/E席.app/Contents/Resources/AppIcon.icns"
background = "mac/dmg.tiff"
format = "UDZO"
window_rect = ((240, 180), (660, 462)) # 底图高430，再加上标题栏
default_view = "icon-view"
show_status_bar = show_tab_view = show_toolbar = show_pathbar = show_sidebar = False
icon_size = 112
text_size = 13
icon_locations = {"E席.app": (172, 300), "应用程序": (488, 300)}
