// 试车用的第二块屏幕：接上一块虚拟显示器，进程一结束就等于拔掉。用的是系统没公开的接口，只在测试里用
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
int main(void) {
  @autoreleasepool {
    CGVirtualDisplayDescriptor *d = [NSClassFromString(@"CGVirtualDisplayDescriptor") new];
    if (!d) return puts("没有这个接口"), 1;
    d.queue = dispatch_get_main_queue();
    d.name = @"外接的";
    d.maxPixelsWide = 1280;
    d.maxPixelsHigh = 800;
    d.sizeInMillimeters = CGSizeMake(520, 325);
    d.serialNum = 1;
    d.productID = 0x1234;
    d.vendorID = 0x3456;
    CGVirtualDisplay *v = [[NSClassFromString(@"CGVirtualDisplay") alloc] initWithDescriptor:d];
    CGVirtualDisplaySettings *s = [NSClassFromString(@"CGVirtualDisplaySettings") new];
    s.modes = @[ [[NSClassFromString(@"CGVirtualDisplayMode") alloc] initWithWidth:1280 height:800 refreshRate:60] ];
    printf("%d %u\n", [v applySettings:s], v.displayID);
    fflush(stdout);
    dispatch_main();
  }
}
