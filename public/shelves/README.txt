展柜里的图片放在这里，JPG 或 PNG，长边 1200 像素左右，横的竖的都行，会按原比例显示。
然后在 content/shelves/ 里登记，文件名是地点编号，例如 content/shelves/record-shop.yaml：

bins:
  - name: { zh: 专辑名, en: Album name }
    image: album.jpg

不写 image 时，显示一张写着名字的纸卡。
