// 试车用的第二块屏幕：接上一块虚拟显示器，进程一结束就等于拔掉。用的是系统没公开的接口，只在测试里用
// screen：普通的；screen 2：高清的，一个点合两个像素
#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>
@interface CGVirtualDisplayMode : NSObject
- (instancetype)initWithWidth:(NSUInteger)w height:(NSUInteger)h refreshRate:(double)r;
@end
@interface CGVirtualDisplaySettings : NSObject
@property(nonatomic) unsigned int hiDPI;
@property(nonatomic, strong) NSArray *modes;
@end
@interface CGVirtualDisplayDescriptor : NSObject
@property(nonatomic, strong) dispatch_queue_t queue;
@property(nonatomic, copy) NSString *name;
@property(nonatomic) unsigned int maxPixelsHigh, maxPixelsWide, serialNum, productID, vendorID;
@property(nonatomic) CGSize sizeInMillimeters;
@end
@interface CGVirtualDisplay : NSObject
- (instancetype)initWithDescriptor:(CGVirtualDisplayDescriptor *)d;
- (BOOL)applySettings:(CGVirtualDisplaySettings *)s;
@property(nonatomic, readonly) CGDirectDisplayID displayID;
@end
int main(int n, char **a) {
  @autoreleasepool {
    int k = n > 1 && atoi(a[1]) == 2 ? 2 : 1;
    CGVirtualDisplayDescriptor *d = [NSClassFromString(@"CGVirtualDisplayDescriptor") new];
    if (!d) return puts("没有这个接口"), 1;
    d.queue = dispatch_get_main_queue();
    d.name = @"外接的";
    d.maxPixelsWide = 1280 * k;
    d.maxPixelsHigh = 800 * k;
    d.sizeInMillimeters = CGSizeMake(520, 325);
    d.serialNum = k;
    d.productID = 0x1234;
    d.vendorID = 0x3456;
    CGVirtualDisplay *v = [[NSClassFromString(@"CGVirtualDisplay") alloc] initWithDescriptor:d];
    CGVirtualDisplaySettings *s = [NSClassFromString(@"CGVirtualDisplaySettings") new];
    s.hiDPI = k == 2;
    s.modes = @[ [[NSClassFromString(@"CGVirtualDisplayMode") alloc] initWithWidth:1280 height:800 refreshRate:60] ];
    printf("%d %u\n", [v applySettings:s], v.displayID);
    if (k == 2) { // 系统先给的是普通的那一档，换成高清的
      sleep(2);
      NSDictionary *all = @{(__bridge NSString *)kCGDisplayShowDuplicateLowResolutionModes : @YES};
      NSArray *m = CFBridgingRelease(CGDisplayCopyAllDisplayModes(v.displayID, (__bridge CFDictionaryRef)all));
      for (id x in m) {
        CGDisplayModeRef q = (__bridge CGDisplayModeRef)x;
        size_t w = CGDisplayModeGetWidth(q), p = CGDisplayModeGetPixelWidth(q);
        printf("%zu点 %zu像素\n", w, p);
        if (w == 1280 && p == 2560) printf("换过去 %d\n", CGDisplaySetDisplayMode(v.displayID, q, NULL));
      }
    }
    fflush(stdout);
    dispatch_main();
  }
}
