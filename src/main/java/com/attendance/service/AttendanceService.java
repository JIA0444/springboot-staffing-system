package com.attendance.service;

import com.attendance.entity.Attendance;
import com.attendance.vo.AttendanceVO;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

public interface AttendanceService extends IService<Attendance> {
    List<AttendanceVO> listAttendanceWithEmp();
    IPage<AttendanceVO> pageAttendanceWithEmp(Page<AttendanceVO> page);

}
